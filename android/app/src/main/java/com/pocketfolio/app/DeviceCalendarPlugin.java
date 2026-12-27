package com.pocketfolio.app;

import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.provider.CalendarContract;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

@CapacitorPlugin(name = "DeviceCalendar")
public class DeviceCalendarPlugin extends Plugin {
    @PluginMethod
    public void open(PluginCall call) {
        Long start = call.getLong("startsAt");
        Long end = call.getLong("endsAt");
        if (start == null || end == null || end <= start) {
            call.reject("Invalid event time");
            return;
        }

        // Let the user review and save the event without requesting calendar access.
        Intent intent = calendarDraft(start, end, call.getString("title"), call.getString("location"));
        try {
            launch(intent);
            call.resolve();
        } catch (ActivityNotFoundException | SecurityException error) {
            call.reject("Calendar unavailable", error);
        }
    }

    void launch(Intent intent) {
        getActivity().startActivity(intent);
    }

    static Intent calendarDraft(long start, long end, String title, String location) {
        return new Intent(Intent.ACTION_INSERT, CalendarContract.Events.CONTENT_URI)
            .putExtra(CalendarContract.EXTRA_EVENT_BEGIN_TIME, start)
            .putExtra(CalendarContract.EXTRA_EVENT_END_TIME, end)
            .putExtra(CalendarContract.Events.TITLE, title)
            .putExtra(CalendarContract.Events.EVENT_LOCATION, location);
    }
}
