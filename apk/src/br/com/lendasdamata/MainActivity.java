package br.com.lendasdamata;

import android.annotation.SuppressLint;
import android.app.Activity;
import android.os.Build;
import android.os.Bundle;
import android.speech.tts.TextToSpeech;
import android.speech.tts.UtteranceProgressListener;
import android.util.Log;
import android.view.View;
import android.view.WindowManager;
import android.webkit.JavascriptInterface;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Toast;

import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.util.Locale;

/**
 * Lendas da Mata — O Resgate
 *
 * Casca Android (WebView) que roda o jogo offline, embutido no APK.
 * O HTML fica em assets/LendasDaMata.html e e servido por uma origem https
 * sintetica (appassets.local) para que o localStorage/save funcione direito.
 */
public class MainActivity extends Activity {

    private static final String START_URL = "https://appassets.local/LendasDaMata.html";
    private static final String BASE_URL = "https://appassets.local/";
    private static final String ASSET = "LendasDaMata.html";

    private WebView web;
    private TextToSpeech tts;
    private volatile boolean ttsReady = false;
    private final StringBuilder consoleLog = new StringBuilder();
    private volatile boolean gameChecked = false;

    @SuppressLint("SetJavaScriptEnabled")
    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);

        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) {
            WindowManager.LayoutParams lp = getWindow().getAttributes();
            lp.layoutInDisplayCutoutMode =
                    WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES;
            getWindow().setAttributes(lp);
        }

        initTts();

        web = new WebView(this);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setDatabaseEnabled(true);
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setSupportZoom(false);
        s.setBuiltInZoomControls(false);
        s.setDisplayZoomControls(false);
        s.setLoadWithOverviewMode(false);
        s.setUseWideViewPort(false);
        s.setTextZoom(100);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(false);
        s.setCacheMode(WebSettings.LOAD_NO_CACHE);
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.LOLLIPOP) {
            s.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        }

        web.setBackgroundColor(0xFF04060A);
        web.setOverScrollMode(View.OVER_SCROLL_NEVER);

        web.setWebChromeClient(new WebChromeClient() {
            @Override
            public boolean onConsoleMessage(android.webkit.ConsoleMessage m) {
                Log.d("LendasWeb", m.message() + " @" + m.lineNumber());
                if (consoleLog.length() < 2000) {
                    consoleLog.append(m.message()).append(" @").append(m.lineNumber()).append('\n');
                }
                return true;
            }
        });

        web.setWebViewClient(new WebViewClient() {
            @Override
            public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
                if (request != null && request.getUrl() != null
                        && "appassets.local".equals(request.getUrl().getHost())) {
                    try {
                        InputStream in = getAssets().open(ASSET);
                        return new WebResourceResponse("text/html", "utf-8", in);
                    } catch (Exception e) {
                        byte[] msg = "Arquivo do jogo nao encontrado no APK.".getBytes();
                        return new WebResourceResponse("text/plain", "utf-8",
                                new ByteArrayInputStream(msg));
                    }
                }
                return super.shouldInterceptRequest(view, request);
            }

            @Override
            public void onPageFinished(WebView view, String url) {
                super.onPageFinished(view, url);
                Log.d("LendasWeb", "pagina carregada: " + url);
            }

            @Override
            public void onReceivedError(WebView view, int errorCode, String description,
                                        String failingUrl) {
                super.onReceivedError(view, errorCode, description, failingUrl);
                Log.e("LendasWeb", "erro " + errorCode + ": " + description + " em " + failingUrl);
                showFatalPage("Nao foi possivel abrir o jogo no WebView deste aparelho ("
                        + errorCode + ").");
            }
        });

        web.addJavascriptInterface(new TtsBridge(), "AndroidTTS");
        web.addJavascriptInterface(new GameBridge(), "AndroidGame");

        setContentView(web);
        hideSystemUi();
        loadGame();
        startWatchdog();
        try {
            Toast.makeText(this, "Matadores de Lendas v1.6", Toast.LENGTH_SHORT).show();
        } catch (Exception ignored) {
        }
    }

    /**
     * Depois de alguns segundos, confere se o jogo realmente desenhou quadros.
     * Se nao desenhou (WebView sem canvas, renderer travado etc.), mostra uma
     * tela de diagnostico legivel em vez de deixar a tela preta.
     */
    private void startWatchdog() {
        web.postDelayed(new Runnable() {
            @Override
            public void run() {
                if (web == null || gameChecked) return;
                web.evaluateJavascript(
                        "(function(){try{return 'B'+(window.__gameBooted?1:0)"
                                + "+'F'+(window.__framesDrawn||0)"
                                + "+'K'+(window.__blackCanvas?1:0)"
                                + "+'E'+(window.__lastErr?1:0);}catch(e){return 'JSERR';}})()",
                        value -> {
                            if (web == null) return;
                            String v = value == null ? "" : value.replace("\"", "");
                            gameChecked = true;
                            boolean booted = v.contains("B1");
                            boolean black = v.contains("K1");
                            int frames = 0;
                            try {
                                int i = v.indexOf('F');
                                int j = v.indexOf('K', i);
                                if (i >= 0 && j > i) {
                                    frames = Integer.parseInt(v.substring(i + 1, j).trim());
                                }
                            } catch (Exception ignored) {
                            }
                            if (booted && frames >= 3 && !black) return;
                            if (black) {
                                try {
                                    web.setLayerType(View.LAYER_TYPE_SOFTWARE, null);
                                } catch (Exception ignored) {
                                }
                                return;
                            }
                            String detail = "WebView: " + (web.getSettings().getUserAgentString()) + "\n"
                                    + "Estado: " + v + "\n"
                                    + "Console: " + (consoleLog.length() == 0 ? "(vazio)" : consoleLog.toString());
                            showFatalPage("O jogo nao conseguiu desenhar nesta tela.\n\n" + detail);
                        });
            }
        }, 8000);
    }

    /**
     * Carrega o HTML do jogo direto da memoria (assets), sem depender de rede
     * nem da interceptacao de requisicoes. Isso evita a tela preta em aparelhos
     * em que o WebView nao entrega a requisicao inicial para shouldInterceptRequest.
     */
    private void loadGame() {
        String html = null;
        try {
            InputStream in = getAssets().open(ASSET);
            ByteArrayOutputStream out = new ByteArrayOutputStream(Math.max(1024, in.available()));
            byte[] buf = new byte[16 * 1024];
            int n;
            while ((n = in.read(buf)) != -1) {
                out.write(buf, 0, n);
            }
            in.close();
            html = new String(out.toByteArray(), "UTF-8");
        } catch (Exception e) {
            Log.e("LendasWeb", "falha ao ler o HTML do jogo", e);
        }

        if (html != null && html.length() > 0) {
            // Base URL https garante localStorage/save e mantem a origem que o
            // shim de dublagem espera. Nao faz requisicoes de rede.
            web.loadDataWithBaseURL(BASE_URL, html, "text/html", "utf-8", null);
        } else {
            web.loadUrl(START_URL);
        }
    }

    private void showFatalPage(String message) {
        if (web == null) return;
        String safe = message == null ? "" : message
                .replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;");
        String page = "<!DOCTYPE html><html><head><meta charset='utf-8'>"
                + "<meta name='viewport' content='width=device-width,initial-scale=1'>"
                + "<style>html,body{height:100%;margin:0;background:#04060a;color:#e8c96a;"
                + "font:600 18px sans-serif;display:flex;align-items:center;justify-content:center;"
                + "text-align:center;padding:24px;box-sizing:border-box}"
                + "div{white-space:pre-wrap;word-break:break-word;max-height:100%;overflow:auto;"
                + "font-size:13px;text-align:left}</style></head>"
                + "<body><div>" + safe + "</div></body></html>";
        web.loadDataWithBaseURL(BASE_URL, page, "text/html", "utf-8", null);
    }

    private void initTts() {
        tts = new TextToSpeech(this, status -> {
            if (status != TextToSpeech.SUCCESS) return;
            try {
                int r = tts.setLanguage(new Locale("pt", "BR"));
                if (r == TextToSpeech.LANG_MISSING_DATA || r == TextToSpeech.LANG_NOT_SUPPORTED) {
                    r = tts.setLanguage(Locale.getDefault());
                }
                if (r == TextToSpeech.LANG_MISSING_DATA || r == TextToSpeech.LANG_NOT_SUPPORTED) {
                    tts.setLanguage(Locale.US);
                }
                tts.setOnUtteranceProgressListener(new UtteranceProgressListener() {
                    @Override
                    public void onStart(String utteranceId) {
                    }

                    @Override
                    public void onDone(String utteranceId) {
                        notifyTts("__androidTTSEnd");
                    }

                    @Override
                    public void onError(String utteranceId) {
                        notifyTts("__androidTTSError");
                    }
                });
                ttsReady = true;
            } catch (Exception e) {
                ttsReady = false;
                Log.w("LendasTTS", "TextToSpeech indisponivel", e);
            }
        });
    }

    private void notifyTts(final String fn) {
        runOnUiThread(() -> {
            if (web != null) {
                web.evaluateJavascript("window." + fn + " && window." + fn + "()", null);
            }
        });
    }

    private void hideSystemUi() {
        getWindow().getDecorView().setSystemUiVisibility(
                View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY
                        | View.SYSTEM_UI_FLAG_FULLSCREEN
                        | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION
                        | View.SYSTEM_UI_FLAG_LAYOUT_STABLE
                        | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN
                        | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION);
    }

    @Override
    public void onWindowFocusChanged(boolean hasFocus) {
        super.onWindowFocusChanged(hasFocus);
        if (hasFocus) hideSystemUi();
    }

    @Override
    public void onBackPressed() {
        if (web == null) {
            super.onBackPressed();
            return;
        }
        web.evaluateJavascript(
                "(function(){try{return (typeof Game!=='undefined' && Game)?Game.state:'none';}"
                        + "catch(e){return 'none';}})()",
                value -> {
                    String state = value == null ? "none" : value.replace("\"", "");
                    if ("menu".equals(state) || "none".equals(state)) {
                        finish();
                    } else {
                        // O jogo ja trata Escape: pausa, volta, pula dialogo...
                        web.evaluateJavascript(
                                "window.dispatchEvent(new KeyboardEvent('keydown',"
                                        + "{code:'Escape',key:'Escape',bubbles:true}))",
                                null);
                    }
                });
    }

    @Override
    protected void onPause() {
        if (web != null) {
            // Silencia o audio sintetizado e a dublagem ao sair do app.
            web.evaluateJavascript(
                    "try{AudioSys.stopSpeech();if(AudioSys.ctx){AudioSys.ctx.suspend();}}catch(e){}", null);
            web.onPause();
            web.pauseTimers();
        }
        if (tts != null) {
            try {
                tts.stop();
            } catch (Exception ignored) {
            }
        }
        super.onPause();
    }

    @Override
    protected void onResume() {
        super.onResume();
        hideSystemUi();
        if (web != null) {
            web.resumeTimers();
            web.onResume();
            web.evaluateJavascript("try{AudioSys.resume();}catch(e){}", null);
        }
    }

    @Override
    protected void onDestroy() {
        if (tts != null) {
            try {
                tts.stop();
            } catch (Exception ignored) {
            }
            tts.shutdown();
            tts = null;
        }
        if (web != null) {
            web.destroy();
            web = null;
        }
        super.onDestroy();
    }

    /** Ponte de diagnostico/contorno: o JS pode pedir renderizacao por software. */
    public class GameBridge {
        @JavascriptInterface
        public void softwareMode() {
            runOnUiThread(new Runnable() {
                @Override
                public void run() {
                    if (web == null) return;
                    try {
                        web.setLayerType(View.LAYER_TYPE_SOFTWARE, null);
                        Log.w("LendasWeb", "canvas preto: ativando renderizacao por software");
                    } catch (Exception ignored) {
                    }
                }
            });
        }

        @JavascriptInterface
        public String version() {
            return "1.3";
        }
    }

    /** Ponte de dublagem: o shim em JS usa window.AndroidTTS.speak(...). */
    public class TtsBridge {
        @JavascriptInterface
        public void speak(String text, String lang, float rate, float pitch) {
            if (!ttsReady || tts == null || text == null || text.isEmpty()) return;
            try {
                Locale loc = new Locale("pt", "BR");
                if (lang != null && lang.length() >= 2) {
                    String[] parts = lang.replace('_', '-').split("-");
                    loc = parts.length > 1 ? new Locale(parts[0], parts[1]) : new Locale(parts[0]);
                }
                tts.setLanguage(loc);
                tts.setSpeechRate(rate > 0.1f && rate < 3f ? rate : 1f);
                tts.setPitch(pitch > 0.1f && pitch < 2.5f ? pitch : 1f);
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.LOLLIPOP) {
                    tts.speak(text, TextToSpeech.QUEUE_FLUSH, null,
                            "lendas-" + System.currentTimeMillis());
                } else {
                    tts.speak(text, TextToSpeech.QUEUE_FLUSH, null);
                }
            } catch (Exception e) {
                Log.w("LendasTTS", "falha ao falar", e);
            }
        }

        @JavascriptInterface
        public void stop() {
            if (ttsReady && tts != null) {
                try {
                    tts.stop();
                } catch (Exception ignored) {
                }
            }
        }

        @JavascriptInterface
        public boolean ready() {
            return ttsReady;
        }
    }
}
