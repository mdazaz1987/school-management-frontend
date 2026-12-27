/** Choices in the form of a teacher. They are saved as written here; the screens translate them. */
export const MARITAL_STATUSES = ['Single', 'Married', 'Widowed', 'Divorced', 'Separated'];
export const EMPLOYMENT_TYPES = ['Full-time', 'Part-time', 'Contract', 'Temporary', 'Guest'];
export const DEPARTMENTS = ['Pre-primary', 'Primary', 'Languages', 'Mathematics', 'Science', 'Social science', 'Commerce', 'Computer science', 'Arts and music', 'Sports', 'Administration'];
export const DEGREES = ['10th', '12th', 'Diploma', 'D.El.Ed', 'B.A.', 'B.Sc.', 'B.Com.', 'B.C.A.', 'B.Tech.', 'B.Ed.', 'B.P.Ed.', 'M.A.', 'M.Sc.', 'M.Com.', 'M.C.A.', 'M.Tech.', 'M.Ed.', 'M.Phil.', 'Ph.D.'];
export const COUNTRIES = ['India', 'Bangladesh', 'Bhutan', 'Nepal', 'Pakistan', 'Sri Lanka', 'United Arab Emirates'];
/** The states and union territories of India. */
export const INDIAN_STATES = [
  'Andaman and Nicobar Islands', 'Andhra Pradesh', 'Arunachal Pradesh', 'Assam', 'Bihar', 'Chandigarh', 'Chhattisgarh',
  'Dadra and Nagar Haveli and Daman and Diu', 'Delhi', 'Goa', 'Gujarat', 'Haryana', 'Himachal Pradesh', 'Jammu and Kashmir', 'Jharkhand',
  'Karnataka', 'Kerala', 'Ladakh', 'Lakshadweep', 'Madhya Pradesh', 'Maharashtra', 'Manipur', 'Meghalaya', 'Mizoram', 'Nagaland', 'Odisha',
  'Puducherry', 'Punjab', 'Rajasthan', 'Sikkim', 'Tamil Nadu', 'Telangana', 'Tripura', 'Uttar Pradesh', 'Uttarakhand', 'West Bengal',
];
export const isIndia = (country?: string) => /^(india|bharat|भारत)$/i.test((country || '').trim());
