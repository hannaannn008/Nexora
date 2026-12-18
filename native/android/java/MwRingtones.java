package com.jeememory.recall;

import android.content.Context;
import android.content.SharedPreferences;
import android.content.res.AssetFileDescriptor;
import android.media.AudioAttributes;
import android.media.MediaPlayer;
import android.media.RingtoneManager;
import android.net.Uri;
import android.os.PowerManager;

import org.json.JSONArray;
import org.json.JSONObject;

import java.io.File;
import java.io.FileOutputStream;

/** Ringtone library: built-in "loud" (bundled res/raw/loud.mp3), the device default alarm tone, and user-added files (copied into app storage, deletable). */
final class MwRingtones {
    static final String BUILTIN = "builtin:loud", SYSTEM = "system:alarm";

    static File dir(Context c) { File d = new File(c.getFilesDir(), "ringtones"); if (!d.exists()) d.mkdirs(); return d; }

    static JSONArray meta(Context c) {
        try { return new JSONArray(MwScheduler.prefs(c).getString("ringtones", "[]")); } catch (Exception e) { return new JSONArray(); }
    }

    private static void saveMeta(Context c, JSONArray a) { MwScheduler.prefs(c).edit().putString("ringtones", a.toString()).apply(); }

    static File file(Context c, String id) {
        JSONArray a = meta(c);
        for (int i = 0; i < a.length(); i++) {
            JSONObject o = a.optJSONObject(i);
            if (o != null && id.equals(o.optString("id"))) return new File(dir(c), o.optString("file"));
        }
        return new File(dir(c), "missing");
    }

    static JSONArray list(Context c) throws Exception {
        JSONArray out = new JSONArray();
        out.put(new JSONObject().put("id", BUILTIN).put("name", "Loud alarm (built-in)").put("builtin", true));
        out.put(new JSONObject().put("id", SYSTEM).put("name", "Device default alarm tone").put("builtin", true));
        JSONArray a = meta(c);
        for (int i = 0; i < a.length(); i++) {
            JSONObject o = a.optJSONObject(i);
            if (o == null) continue;
            File f = new File(dir(c), o.optString("file"));
            if (!f.exists()) continue;
            out.put(new JSONObject().put("id", "user:" + o.optString("id")).put("name", o.optString("name")).put("builtin", false).put("size", f.length()));
        }
        return out;
    }

    /** Appends one base64 chunk. first=true starts a fresh temp file. */
    static void appendChunk(Context c, String id, byte[] data, boolean first) throws Exception {
        File tmp = new File(dir(c), "tmp_" + id);
        if (first && tmp.exists()) tmp.delete();
        if (tmp.length() + data.length > 25L * 1024 * 1024) { tmp.delete(); throw new Exception("File is larger than 25 MB"); }
        FileOutputStream fo = new FileOutputStream(tmp, true);
        try { fo.write(data); } finally { fo.close(); }
    }

    /** Validates the temp file by actually preparing it with MediaPlayer, then registers it. Returns the new ringtone id ("user:..."). */
    static String finish(Context c, String id, String name) throws Exception {
        File tmp = new File(dir(c), "tmp_" + id);
        if (!tmp.exists() || tmp.length() < 1024) throw new Exception("Nothing was received");
        MediaPlayer m = new MediaPlayer();
        try {
            m.setDataSource(tmp.getAbsolutePath());
            m.prepare();
            if (m.getDuration() < 500) throw new Exception("Audio is too short");
        } catch (Exception e) {
            tmp.delete();
            throw new Exception("This file could not be played by Android (use MP3, M4A, OGG or WAV)");
        } finally { try { m.release(); } catch (Exception e) { /* ignore */ } }
        String ext = "bin";
        int dot = name == null ? -1 : name.lastIndexOf('.');
        if (dot > 0 && name.length() - dot <= 6) ext = name.substring(dot + 1).replaceAll("[^A-Za-z0-9]", "");
        String fileName = id + "." + ext;
        File dst = new File(dir(c), fileName);
        if (dst.exists()) dst.delete();
        if (!tmp.renameTo(dst)) throw new Exception("Could not store the file");
        JSONArray a = meta(c);
        a.put(new JSONObject().put("id", id).put("name", name == null || name.length() == 0 ? "Custom ringtone" : name).put("file", fileName));
        saveMeta(c, a);
        return "user:" + id;
    }

    static boolean delete(Context c, String fullId) {
        if (fullId == null || !fullId.startsWith("user:")) return false;      // built-ins can never be deleted: they are the safety net
        String id = fullId.substring(5);
        JSONArray a = meta(c), keep = new JSONArray();
        boolean found = false;
        for (int i = 0; i < a.length(); i++) {
            JSONObject o = a.optJSONObject(i);
            if (o == null) continue;
            if (id.equals(o.optString("id"))) { new File(dir(c), o.optString("file")).delete(); found = true; }
            else keep.put(o);
        }
        saveMeta(c, keep);
        return found;
    }

    /** Opens a prepared MediaPlayer for the id (alarm audio attributes). Throws when the source is unusable. */
    static MediaPlayer open(Context c, String id, float vol, boolean loop) throws Exception {
        MediaPlayer m = new MediaPlayer();
        try {
            m.setAudioAttributes(new AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_ALARM).setContentType(AudioAttributes.CONTENT_TYPE_MUSIC).build());
            try { m.setWakeMode(c, PowerManager.PARTIAL_WAKE_LOCK); } catch (Exception e) { /* optional */ }
            if (id != null && id.startsWith("user:")) {
                File f = file(c, id.substring(5));
                if (!f.exists()) throw new Exception("missing file");
                m.setDataSource(f.getAbsolutePath());
            } else if (SYSTEM.equals(id)) {
                Uri u = RingtoneManager.getDefaultUri(RingtoneManager.TYPE_ALARM);
                if (u == null) u = RingtoneManager.getDefaultUri(RingtoneManager.TYPE_RINGTONE);
                m.setDataSource(c, u);
            } else {
                AssetFileDescriptor afd = c.getResources().openRawResourceFd(R.raw.loud);
                try { m.setDataSource(afd.getFileDescriptor(), afd.getStartOffset(), afd.getLength()); } finally { afd.close(); }
            }
            m.setLooping(loop);
            m.setVolume(vol, vol);
            m.prepare();
            return m;
        } catch (Exception e) {
            try { m.release(); } catch (Exception e2) { /* ignore */ }
            throw e;
        }
    }
}
