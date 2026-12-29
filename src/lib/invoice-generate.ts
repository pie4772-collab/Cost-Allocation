/** 청구서 생성 시 해외법인 주소 검증 — 주소가 없어도 생성은 계속하고 경고만 남긴다. */
export function overseasAddressWarning(company: {
  nameKo: string;
  companyType: string;
  addresses: Array<{ isPrimary: boolean; deletedAt?: Date | null }>;
}): string | null {
  if (company.companyType !== "OVERSEAS") return null;
  const primary = company.addresses.find((a) => a.isPrimary && !a.deletedAt);
  if (primary) return null;
  return `${company.nameKo} 해외법인의 청구 주소가 없습니다. 주소 없이 청구서를 생성합니다.`;
}
