export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type SimulationRunStatus = 'in_progress' | 'completed' | 'abandoned';

export interface Database {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string;
          display_name: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id: string;
          display_name?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          display_name?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      simulation_runs: {
        Row: {
          id: string;
          user_id: string | null;
          story_id: string;
          story_version: string;
          status: SimulationRunStatus;
          current_step_id: string | null;
          initial_state: Json;
          assumptions: Json;
          started_at: string;
          completed_at: string | null;
        };
        Insert: {
          id?: string;
          user_id?: string | null;
          story_id: string;
          story_version: string;
          status?: SimulationRunStatus;
          current_step_id?: string | null;
          initial_state: Json;
          assumptions: Json;
          started_at?: string;
          completed_at?: string | null;
        };
        Update: {
          id?: string;
          user_id?: string | null;
          story_id?: string;
          story_version?: string;
          status?: SimulationRunStatus;
          current_step_id?: string | null;
          initial_state?: Json;
          assumptions?: Json;
          started_at?: string;
          completed_at?: string | null;
        };
        Relationships: [];
      };
      simulation_choices: {
        Row: {
          id: string;
          run_id: string;
          step_id: string;
          choice_id: string;
          choice_order: number;
          resulting_snapshot: Json;
          created_at: string;
        };
        Insert: {
          id?: string;
          run_id: string;
          step_id: string;
          choice_id: string;
          choice_order: number;
          resulting_snapshot: Json;
          created_at?: string;
        };
        Update: {
          id?: string;
          run_id?: string;
          step_id?: string;
          choice_id?: string;
          choice_order?: number;
          resulting_snapshot?: Json;
          created_at?: string;
        };
        Relationships: [];
      };
      learning_progress: {
        Row: {
          id: string;
          user_id: string;
          story_id: string;
          completion_count: number;
          last_completed_at: string | null;
          concepts_completed: Json;
        };
        Insert: {
          id?: string;
          user_id: string;
          story_id: string;
          completion_count?: number;
          last_completed_at?: string | null;
          concepts_completed?: Json;
        };
        Update: {
          id?: string;
          user_id?: string;
          story_id?: string;
          completion_count?: number;
          last_completed_at?: string | null;
          concepts_completed?: Json;
        };
        Relationships: [];
      };
    };
    Views: Record<string, never>;
    Functions: Record<string, never>;
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
}
