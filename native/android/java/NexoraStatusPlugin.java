package com.jeememory.recall;

import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import java.text.ParsePosition;
import java.text.SimpleDateFormat;
import java.util.Date;
import java.util.Locale;

import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

import org.json.JSONObject;

/** Publishes only the three daily recall-session completion flags to the paired JARVIS app. */
@CapacitorPlugin(name = "NexoraStatus")
public class NexoraStatusPlugin extends Plugin {
    public static final String ACTION_RECALL_STATUS = "com.jeememory.recall.action.RECALL_STATUS";
    private static final String PREFS = "nexora_sentinel_status";

    @PluginMethod
    public void publishDailyStatus(PluginCall call) {
        try {
            String date = call.getString("date", "");
            int count = call.getInt("sessionsCompleted", -1);
            boolean morning = call.getBoolean("morningDone", false);
            boolean afternoon = call.getBoolean("afternoonDone", false);
            boolean night = call.getBoolean("nightDone", false);
            if (!isValidDate(date) || !date.equals(todayKey())) {
                call.reject("Invalid or stale local date");
                return;
            }
            int verifiedCount = (morning ? 1 : 0) + (afternoon ? 1 : 0) + (night ? 1 : 0);
            if (count < 0 || count > 3 || count != verifiedCount) {
                call.reject("Recall slot count does not match completion flags");
                return;
            }
            Context context = getContext();
            SharedPreferences prefs = context.getSharedPreferences(PREFS, Context.MODE_PRIVATE);
            prefs.edit().putString("date", date).putInt("count", verifiedCount)
                    .putBoolean("morning", morning).putBoolean("afternoon", afternoon)
                    .putBoolean("night", night).apply();

            Intent status = new Intent(ACTION_RECALL_STATUS);
            status.setPackage("com.nexora.jarvis");
            status.putExtra("schema_version", 1);
            status.putExtra("local_date", date);
            status.putExtra("completed_count", verifiedCount);
            status.putExtra("morning", morning);
            status.putExtra("afternoon", afternoon);
            status.putExtra("night", night);
            // JARVIS declares this as a signature-level permission. Both release APKs
            // must use the same owner-controlled signing certificate.
            context.sendBroadcast(status, "com.nexora.jarvis.permission.RECEIVE_NEXORA_STATUS");
            JSONObject result = new JSONObject().put("date", date).put("sessionsCompleted", verifiedCount)
                    .put("morningDone", morning).put("afternoonDone", afternoon).put("nightDone", night);
            call.resolve(new com.getcapacitor.JSObject(result.toString()));
        } catch (Exception error) {
            call.reject("Could not publish recall status", error);
        }
    }


    /** Publishes a one-time, user-confirmed aggregate of verified real-PYQ performance. */
    @PluginMethod
    public void publishPerformanceSummary(PluginCall call) {
        try {
            if (!call.getBoolean("userConfirmed", false)) {
                call.reject("User confirmation is required");
                return;
            }
            JSONObject summary = call.getObject("summary");
            if (summary == null || summary.optInt("schema_version", -1) != 1 ||
                    !"real_pyq_full_length_uninterrupted".equals(summary.optString("source"))) {
                call.reject("Unsupported performance summary");
                return;
            }
            int mockCount = summary.optInt("real_pyq_count", 0);
            double latestScore = summary.optDouble("latest_score", Double.NaN);
            double latestMax = summary.optDouble("latest_max", Double.NaN);
            double average = summary.optDouble("average_percent_last3", Double.NaN);
            long latestAt = summary.optLong("latest_attempt_at_ms", 0L);
            long now = System.currentTimeMillis();
            org.json.JSONArray subjects = summary.optJSONArray("subjects");
            org.json.JSONArray weakest = summary.optJSONArray("weakest_chapters");
            if (mockCount < 1 || mockCount > 1000 || (Double.isNaN(latestScore) || Double.isInfinite(latestScore)) ||
                    (Double.isNaN(latestMax) || Double.isInfinite(latestMax)) || latestMax <= 0 || latestMax > 1000 ||
                    latestScore < -500 || latestScore > latestMax || (Double.isNaN(average) || Double.isInfinite(average)) ||
                    average < 0 || average > 100 || latestAt <= 0 || latestAt > now + 60_000L ||
                    subjects == null || subjects.length() != 3 || weakest == null || weakest.length() > 3) {
                call.reject("Performance summary is outside allowed bounds");
                return;
            }
            String subjectsJson = subjects.toString();
            String weakestJson = weakest.toString();
            if (subjectsJson.length() > 1200 || weakestJson.length() > 1200) {
                call.reject("Performance summary is too large");
                return;
            }

            Intent status = new Intent("com.jeememory.recall.action.PERFORMANCE_SUMMARY");
            status.setPackage("com.nexora.jarvis");
            status.putExtra("schema_version", 1);
            status.putExtra("source", "real_pyq_full_length_uninterrupted");
            status.putExtra("real_pyq_count", mockCount);
            status.putExtra("latest_score", latestScore);
            status.putExtra("latest_max", latestMax);
            status.putExtra("latest_attempt_at_ms", latestAt);
            status.putExtra("average_percent_last3", average);
            status.putExtra("subjects_json", subjectsJson);
            status.putExtra("weakest_chapters_json", weakestJson);
            getContext().sendBroadcast(status, "com.nexora.jarvis.permission.RECEIVE_NEXORA_STATUS");
            JSONObject result = new JSONObject().put("published", true).put("realPyqCount", mockCount);
            call.resolve(new com.getcapacitor.JSObject(result.toString()));
        } catch (Exception error) {
            call.reject("Could not publish performance summary", error);
        }
    }

    private static boolean isValidDate(String value) {
        if (value == null || !value.matches("\\d{4}-\\d{2}-\\d{2}")) return false;
        SimpleDateFormat format = new SimpleDateFormat("yyyy-MM-dd", Locale.US);
        format.setLenient(false);
        ParsePosition position = new ParsePosition(0);
        Date parsed = format.parse(value, position);
        return parsed != null && position.getIndex() == value.length() && value.equals(format.format(parsed));
    }

    private static String todayKey() {
        return new SimpleDateFormat("yyyy-MM-dd", Locale.US).format(new Date());
    }
}
