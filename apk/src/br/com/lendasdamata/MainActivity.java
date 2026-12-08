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

import java.io.ByteArrayInputStream;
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
    private static final String ASSET = "LendasDaMata.html";

    private WebView web;
    private TextToSpeech tts;
    private volatile boolean ttsReady = false;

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
        });

        web.addJavascriptInterface(new TtsBridge(), "AndroidTTS");

        setContentView(web);
        hideSystemUi();
        web.loadUrl(START_URL);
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
