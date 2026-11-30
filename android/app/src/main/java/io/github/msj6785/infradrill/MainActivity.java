package io.github.msj6785.infradrill;

import android.app.Activity;
import android.app.AlertDialog;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.graphics.Color;
import android.net.Uri;
import android.os.Bundle;
import android.text.InputType;
import android.view.View;
import android.view.WindowInsets;
import android.webkit.WebResourceError;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Button;
import android.widget.EditText;
import android.widget.LinearLayout;
import android.widget.TextView;
import android.widget.Toast;

import java.io.ByteArrayInputStream;
import java.net.URI;
import java.util.Collections;
import java.util.Objects;

public final class MainActivity extends Activity {
    private static final String DEFAULT_SERVER = "http://192.168.56.102:31708/";
    private static final String PREFS = "infra_drill";
    private static final String SERVER = "server";
    private static final int BACKGROUND = Color.rgb(16, 20, 25);

    private volatile URI server;
    private WebView web;
    private TextView connection;
    private boolean pageFailed;

    @Override
    protected void onCreate(Bundle state) {
        super.onCreate(state);
        server = validatedServer(getSharedPreferences(PREFS, MODE_PRIVATE)
                .getString(SERVER, DEFAULT_SERVER));
        if (server == null) server = URI.create(DEFAULT_SERVER);

        LinearLayout layout = new LinearLayout(this);
        layout.setOrientation(LinearLayout.VERTICAL);
        layout.setBackgroundColor(BACKGROUND);
        layout.setOnApplyWindowInsetsListener((view, insets) -> {
            if (android.os.Build.VERSION.SDK_INT >= 30) {
                android.graphics.Insets bars = insets.getInsets(
                        WindowInsets.Type.systemBars() | WindowInsets.Type.displayCutout());
                view.setPadding(bars.left, bars.top, bars.right, bars.bottom);
            }
            return insets;
        });

        LinearLayout toolbar = new LinearLayout(this);
        TextView title = new TextView(this);
        title.setText(R.string.app_name);
        title.setTextColor(Color.rgb(236, 241, 246));
        title.setTextSize(18);
        title.setPadding(dp(16), dp(12), 0, 0);
        toolbar.addView(title, new LinearLayout.LayoutParams(0, dp(48), 1));
        Button refresh = new Button(this);
        refresh.setText("새로고침");
        refresh.setOnClickListener(view -> loadServer());
        toolbar.addView(refresh);
        Button settings = new Button(this);
        settings.setText("서버 주소");
        settings.setOnClickListener(view -> showSettings());
        toolbar.addView(settings);
        layout.addView(toolbar);

        connection = new TextView(this);
        connection.setTextColor(Color.rgb(164, 178, 192));
        connection.setPadding(dp(16), dp(8), dp(16), dp(12));
        layout.addView(connection);

        web = new WebView(this);
        web.setBackgroundColor(BACKGROUND);
        web.getSettings().setJavaScriptEnabled(true);
        web.getSettings().setDomStorageEnabled(true);
        web.getSettings().setAllowFileAccess(false);
        web.getSettings().setAllowContentAccess(false);

        web.setWebViewClient(new WebViewClient() {
            @Override
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                Uri target = request.getUrl();
                if (sameOrigin(target)) return false;
                if (request.isForMainFrame() && request.hasGesture()
                        && "https".equalsIgnoreCase(target.getScheme())) {
                    try {
                        startActivity(new Intent(Intent.ACTION_VIEW, target));
                    } catch (ActivityNotFoundException error) {
                        Toast.makeText(MainActivity.this, "열 수 있는 브라우저가 없습니다.", Toast.LENGTH_SHORT).show();
                    }
                }
                return true;
            }

            @Override
            public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
                if (sameOrigin(request.getUrl())) return null;
                return new WebResourceResponse("text/plain", "UTF-8", 403, "Forbidden",
                        Collections.emptyMap(), new ByteArrayInputStream(new byte[0]));
            }

            @Override
            public void onReceivedError(WebView view, WebResourceRequest request, WebResourceError error) {
                if (request.isForMainFrame()) showConnectionError();
            }

            @Override
            public void onReceivedHttpError(WebView view, WebResourceRequest request, WebResourceResponse response) {
                if (request.isForMainFrame()) showConnectionError();
            }

            @Override
            public void onPageFinished(WebView view, String url) {
                if (!pageFailed) connection.setVisibility(View.GONE);
            }
        });

        layout.addView(web, new LinearLayout.LayoutParams(-1, 0, 1));
        setContentView(layout);
        loadServer();
    }

    private void loadServer() {
        pageFailed = false;
        connection.setText("학습 서버에 연결 중…");
        connection.setVisibility(View.VISIBLE);
        web.stopLoading();
        web.loadUrl(server.toString());
    }

    private void showConnectionError() {
        pageFailed = true;
        connection.setText("서버에 연결할 수 없습니다. 서버 주소와 Tailscale 연결을 확인해 주세요.");
        connection.setVisibility(View.VISIBLE);
    }

    private void showSettings() {
        EditText input = new EditText(this);
        input.setInputType(InputType.TYPE_CLASS_TEXT | InputType.TYPE_TEXT_VARIATION_URI);
        input.setSingleLine(true);
        input.setText(server.toString());
        AlertDialog dialog = new AlertDialog.Builder(this)
                .setTitle("학습 서버 주소")
                .setMessage("쿠버네티스 노드의 내부 IP 또는 Tailscale IPv4 주소와 NodePort를 입력하세요.")
                .setView(input)
                .setNegativeButton("취소", null)
                .setPositiveButton("저장", null)
                .create();
        dialog.setOnShowListener(event -> dialog.getButton(AlertDialog.BUTTON_POSITIVE)
                .setOnClickListener(button -> {
                    URI updated = validatedServer(input.getText().toString().trim());
                    if (updated == null) {
                        input.setError("예: http://100.64.0.10:31708/");
                        return;
                    }
                    server = updated;
                    getSharedPreferences(PREFS, MODE_PRIVATE).edit().putString(SERVER, server.toString()).apply();
                    dialog.dismiss();
                    loadServer();
                }));
        dialog.show();
    }

    private boolean sameOrigin(Uri target) {
        URI current = server;
        return Objects.equals(current.getScheme(), target.getScheme())
                && Objects.equals(current.getHost(), target.getHost())
                && current.getPort() == target.getPort()
                && target.getUserInfo() == null;
    }

    static URI validatedServer(String value) {
        try {
            URI uri = URI.create(value);
            if (!"http".equals(uri.getScheme()) && !"https".equals(uri.getScheme())) return null;
            if (uri.getHost() == null || uri.getUserInfo() != null
                    || uri.getPort() < 1 || uri.getPort() > 65535
                    || uri.getRawQuery() != null || uri.getRawFragment() != null
                    || (!uri.getPath().isEmpty() && !"/".equals(uri.getPath()))) return null;
            String host = uri.getHost();
            if (!host.matches("[0-9]{1,3}(\\.[0-9]{1,3}){3}")) return null;
            String[] parts = host.split("\\.");
            for (String part : parts) {
                if (Integer.parseInt(part) > 255 || (part.length() > 1 && part.charAt(0) == '0')) return null;
            }
            int first = Integer.parseInt(parts[0]), second = Integer.parseInt(parts[1]);
            boolean local = first == 10 || (first == 172 && second >= 16 && second <= 31)
                    || (first == 192 && second == 168) || (first == 100 && second >= 64 && second <= 127);
            return local ? URI.create(uri.getScheme() + "://" + host + ":" + uri.getPort() + "/") : null;
        } catch (IllegalArgumentException error) {
            return null;
        }
    }

    private int dp(int value) {
        return Math.round(value * getResources().getDisplayMetrics().density);
    }

    @Override
    protected void onDestroy() {
        web.destroy();
        super.onDestroy();
    }
}
