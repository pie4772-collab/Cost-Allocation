export const SMTP_PRESETS = [
  { id: "gmail", label: "Gmail", host: "smtp.gmail.com", port: 587, secure: false },
  { id: "naver", label: "네이버 메일", host: "smtp.naver.com", port: 587, secure: false },
  { id: "office365", label: "Microsoft 365", host: "smtp.office365.com", port: 587, secure: false },
  { id: "mailplug", label: "메일플러그", host: "smtp.mailplug.co.kr", port: 465, secure: true },
  { id: "cafe24", label: "Cafe24 메일", host: "smtp.cafe24.com", port: 587, secure: false },
  { id: "custom", label: "직접 입력", host: "", port: 587, secure: false },
] as const;
