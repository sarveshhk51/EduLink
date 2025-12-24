export type VerificationStatus = 'pending' | 'verified' | 'rejected';

export interface Profile {
  id: string;
  email: string;
  full_name: string | null;
  avatar_url: string | null;
  created_at: string;
  updated_at: string;
}

export interface UserRole {
  id: string;
  user_id: string;
  role: 'admin' | 'user';
  created_at: string;
}

export interface Section {
  id: string;
  name: string;
  description: string | null;
  icon: string | null;
  color: string | null;
  doubt_count: number;
  created_at: string;
}

export interface Doubt {
  id: string;
  user_id: string;
  section_id: string;
  title: string;
  content: string;
  logic_verified: VerificationStatus;
  answer_count: number;
  created_at: string;
  updated_at: string;
  profiles?: Profile;
  sections?: Section;
}

export interface Answer {
  id: string;
  doubt_id: string;
  user_id: string;
  content: string;
  is_verified: VerificationStatus;
  created_at: string;
  updated_at: string;
  profiles?: Profile;
}
