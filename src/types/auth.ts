import type { AppRole } from './user';

export interface SignInForm {
  email: string;
  password: string;
}

export interface SignUpForm {
  role: AppRole;
  name: string;
  email: string;
  password: string;
  passwordConfirm: string;
  sports: string;
  business_number?: string;
  representative?: string;
  contact?: string;
  address?: string;
  business_file?: File;
}
