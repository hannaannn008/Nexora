package com.jeememory.recall;

import android.content.Intent;
import android.os.Bundle;

import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        registerPlugin(MwPlugin.class);
        registerPlugin(NexoraStatusPlugin.class);
        super.onCreate(savedInstanceState);
        handleAlarmIntent(getIntent());
    }

    @Override
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        setIntent(intent);
        handleAlarmIntent(intent);
    }

    @Override
    public void onResume() {
        super.onResume();
        MwPlugin.setAlarmWindow(this, MwAlarmService.isActive());
    }

    private void handleAlarmIntent(Intent i) {
        if (i != null && i.getBooleanExtra("mw_alarm", false)) MwPlugin.setAlarmWindow(this, true);
    }
}
