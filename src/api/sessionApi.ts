import { invoke } from '@tauri-apps/api/core'
import { IdeSession, SessionSummary } from '@/types/session'

export const sessionApi = {
  // List all workspaces
  async listWorkspaces(): Promise<string[]> {
    return invoke('list_workspaces')
  },

  // List sessions for the specified workspace
  async listSessions(workspaceHash: string): Promise<SessionSummary[]> {
    return invoke('list_sessions', { workspaceHash })
  },

  // Load a full session
  async loadSession(workspaceHash: string, sessionId: string): Promise<IdeSession> {
    return invoke('load_session', { workspaceHash, sessionId })
  },

  // Delete a session
  async deleteSession(workspaceHash: string, sessionId: string): Promise<void> {
    return invoke('delete_session', { workspaceHash, sessionId })
  },

  // Delete an entire workspace
  async deleteWorkspace(workspaceHash: string): Promise<void> {
    return invoke('delete_workspace', { workspaceHash })
  },

  // Export a session
  async exportSession(
    workspaceHash: string,
    sessionId: string,
    format: 'json' | 'markdown'
  ): Promise<string> {
    return invoke('export_session', { workspaceHash, sessionId, format })
  },

  // Search sessions
  async searchSessions(query: string): Promise<SessionSummary[]> {
    return invoke('search_sessions', { query })
  },
}
