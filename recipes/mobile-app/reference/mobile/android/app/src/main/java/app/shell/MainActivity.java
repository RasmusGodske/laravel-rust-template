package app.shell;

import android.content.Intent;
import android.os.Bundle;
import com.getcapacitor.BridgeActivity;

/** The shell's only screen: Capacitor's WebView, with the AppShell plugin registered and a tapped push handed on. */
public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        registerPlugin(AppShellPlugin.class);
        super.onCreate(savedInstanceState);
        openPathFromIntent(getIntent());
    }

    @Override
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        openPathFromIntent(intent);
    }

    /** A tap on a notification Firebase showed carries the message's data as extras; `url` is where it points. */
    private void openPathFromIntent(Intent intent) {
        if (intent == null || intent.getExtras() == null) return;
        String url = intent.getExtras().getString("url");
        if (url != null) AppShellPlugin.queueOpened(url);
    }
}
