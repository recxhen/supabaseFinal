export type Role = "student" | "faculty" | "admin" | "maintenance";
export type FacilityType = "bathroom" | "elevator" | "ramp" | "lactation";
export type Status = "available" | "unavailable";

export const ROLE_LABEL: Record<Role, string> = {
  student: "學生",
  faculty: "教職員",
  admin: "行政人員",
  maintenance: "維修人員",
};
export const TYPE_LABEL: Record<FacilityType, string> = {
  bathroom: "廁所",
  elevator: "電梯",
  ramp: "斜坡",
  lactation: "哺乳室",
};
export const STATUS_LABEL: Record<Status, string> = {
  available: "可使用 (available)",
  unavailable: "無法使用 (unavailable)",
};

export interface AppUser {
  user_id: string;
  name: string;
  role: Role;
  identity_code: string;
}
export interface PublicUser {
  user_id: string;
  name: string;
  role: Role;
}
export interface Building {
  building_id: number;
  building_name: string;
}
export interface Floor {
  floor_id: number;
  building_id: number;
  floor_number: number;
}
export interface FacilityDetail {
  facility_id: number;
  facility_name: string;
  facility_type: FacilityType;
  status: Status;
  building_id: number;
  building_name: string;
  floor_id: number;
  floor_number: number;
  stall_id: number | null;
  stall_name: string | null;
  stall_number: number | null;
  bathroom_id: number | null;
  bathroom_name: string | null;
  accessible: boolean | null;
  male: boolean | null;
  female: boolean | null;
  all_gender: boolean | null;
}
export interface CommentRow {
  review_id: number;
  user_id: string;
  facility_id: number;
  review_text: string | null;
  score: number;
  created_at: string;
  updated_at: string;
}
export interface RepairRow {
  record_id: number;
  user_id: string;
  facility_id: number;
  record_text: string | null;
  created_at: string;
  updated_at: string;
}
