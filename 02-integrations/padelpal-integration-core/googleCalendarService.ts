/**
 * PadelPal - Google Calendar API Integration Service
 * Author: Ahmed Mahran
 * Purpose: Handles OAuth2 offline token lifecycle, venue calendar routing, and defensive event syncing.
 */

import { google } from 'googleapis';

export interface VenueCalendarConfig {
  venueId: string;
  calendarId: string;
  refreshToken: string;
}

export interface MatchEventPayload {
  matchId: string;
  courtName: string;
  startTime: string; // ISO 8601 string, e.g. 2026-08-30T18:00:00Z
  endTime: string;   // ISO 8601 string, e.g. 2026-08-30T19:30:00Z
  organizerEmail: string;
  participants: string[];
}

export class GoogleCalendarIntegrationService {
  private oauth2Client;

  constructor() {
    this.oauth2Client = new google.auth.OAuth2(
      process.env.GOOGLE_CLIENT_ID,
      process.env.GOOGLE_CLIENT_SECRET,
      process.env.GOOGLE_REDIRECT_URI
    );
  }

  /**
   * Configures an authenticated Google Calendar client using the venue's stored offline refresh token.
   */
  private getAuthenticatedCalendarClient(refreshToken: string) {
    this.oauth2Client.setCredentials({ refresh_token: refreshToken });
    return google.calendar({ version: 'v3', auth: this.oauth2Client });
  }

  /**
   * Syncs a confirmed Padel match to the designated venue calendar.
   */
  async syncMatchToCalendar(
    config: VenueCalendarConfig,
    match: MatchEventPayload
  ): Promise<{ success: boolean; eventId?: string; error?: string }> {
    try {
      const calendar = this.getAuthenticatedCalendarClient(config.refreshToken);

      const event = {
        summary: `Padel Match: ${match.courtName}`,
        description: `Match ID: ${match.matchId}
Organizer: ${match.organizerEmail}
Participants:
- ${match.participants.join('
- ')}`,
        start: {
          dateTime: match.startTime,
          timeZone: 'Africa/Cairo',
        },
        end: {
          dateTime: match.endTime,
          timeZone: 'Africa/Cairo',
        },
        attendees: match.participants.map((email) => ({ email })),
        reminders: {
          useDefault: false,
          overrides: [
            { method: 'email', minutes: 60 },
            { method: 'popup', minutes: 15 },
          ],
        },
      };

      const response = await calendar.events.insert({
        calendarId: config.calendarId,
        requestBody: event,
      });

      return {
        success: true,
        eventId: response.data.id || undefined,
      };
    } catch (err: any) {
      // Defensive handling: log failure telemetry without halting transactional booking
      console.error(`[CalendarSyncError] Venue: ${config.venueId}, Match: ${match.matchId}`, {
        message: err.message,
        code: err.code,
        status: err.status,
      });

      return {
        success: false,
        error: err.message || 'Unknown calendar sync error',
      };
    }
  }

  /**
   * Removes a calendar event upon match cancellation.
   */
  async cancelCalendarEvent(config: VenueCalendarConfig, eventId: string): Promise<boolean> {
    try {
      const calendar = this.getAuthenticatedCalendarClient(config.refreshToken);
      await calendar.events.delete({
        calendarId: config.calendarId,
        eventId: eventId,
      });
      return true;
    } catch (err) {
      console.error(`[CalendarCancelError] Failed to remove event ${eventId}`, err);
      return false;
    }
  }
}
