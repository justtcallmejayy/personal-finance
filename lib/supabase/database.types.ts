export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type AccountType =
  | "checking"
  | "savings"
  | "credit_card"
  | "cash"
  | "investment"
  | "loan"
  | "other";

export type TransactionType = "expense" | "income" | "transfer";
export type BudgetPeriod = "monthly" | "weekly" | "yearly" | "custom";
export type BillFrequency = "weekly" | "bi-weekly" | "monthly" | "quarterly" | "yearly";

export interface Database {
  public: {
    Tables: {
      users: {
        Row: {
          id: string;
          email: string | null;
          full_name: string | null;
          base_currency: string;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id: string;
          email?: string | null;
          full_name?: string | null;
          base_currency?: string;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          email?: string | null;
          full_name?: string | null;
          base_currency?: string;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      accounts: {
        Row: {
          id: string;
          user_id: string;
          name: string;
          type: AccountType;
          currency: string;
          current_balance: number;
          is_active: boolean;
          display_order: number;
          color: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          name: string;
          type: AccountType;
          currency?: string;
          current_balance?: number;
          is_active?: boolean;
          display_order?: number;
          color?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          name?: string;
          type?: AccountType;
          currency?: string;
          current_balance?: number;
          is_active?: boolean;
          display_order?: number;
          color?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      categories: {
        Row: {
          id: string;
          user_id: string | null;
          name: string;
          type: "expense" | "income";
          icon: string | null;
          color: string | null;
          is_system: boolean;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id?: string | null;
          name: string;
          type: "expense" | "income";
          icon?: string | null;
          color?: string | null;
          is_system?: boolean;
          created_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string | null;
          name?: string;
          type?: "expense" | "income";
          icon?: string | null;
          color?: string | null;
          is_system?: boolean;
          created_at?: string;
        };
        Relationships: [];
      };
      transactions: {
        Row: {
          id: string;
          user_id: string;
          account_id: string;
          destination_account_id: string | null;
          category_id: string | null;
          type: TransactionType;
          amount: number;
          date: string;
          payee: string;
          notes: string | null;
          is_internal_transfer: boolean;
          exclude_from_spendable: boolean;
          is_cleared: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          account_id: string;
          destination_account_id?: string | null;
          category_id?: string | null;
          type: TransactionType;
          amount: number;
          date?: string;
          payee: string;
          notes?: string | null;
          is_internal_transfer?: boolean;
          exclude_from_spendable?: boolean;
          is_cleared?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          account_id?: string;
          destination_account_id?: string | null;
          category_id?: string | null;
          type?: TransactionType;
          amount?: number;
          date?: string;
          payee?: string;
          notes?: string | null;
          is_internal_transfer?: boolean;
          exclude_from_spendable?: boolean;
          is_cleared?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      budgets: {
        Row: {
          id: string;
          user_id: string;
          category_id: string;
          amount: number;
          period: BudgetPeriod;
          start_date: string;
          end_date: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          category_id: string;
          amount: number;
          period?: BudgetPeriod;
          start_date: string;
          end_date?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          category_id?: string;
          amount?: number;
          period?: BudgetPeriod;
          start_date?: string;
          end_date?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      bills: {
        Row: {
          id: string;
          user_id: string;
          account_id: string | null;
          category_id: string | null;
          name: string;
          amount: number;
          due_day_of_month: number | null;
          frequency: BillFrequency;
          is_auto_pay: boolean;
          is_active: boolean;
          notes: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          account_id?: string | null;
          category_id?: string | null;
          name: string;
          amount: number;
          due_day_of_month?: number | null;
          frequency?: BillFrequency;
          is_auto_pay?: boolean;
          is_active?: boolean;
          notes?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          account_id?: string | null;
          category_id?: string | null;
          name?: string;
          amount?: number;
          due_day_of_month?: number | null;
          frequency?: BillFrequency;
          is_auto_pay?: boolean;
          is_active?: boolean;
          notes?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      [_ in never]: never;
    };
    Enums: {
      [_ in never]: never;
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
}
