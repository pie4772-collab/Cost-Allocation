export function describeSmtpError(error: unknown, port?: number): string {
  const raw = error instanceof Error ? error.message : String(error);
  const blockedPort25 =
    port === 25 &&
    /ETIMEDOUT|ESOCKET|ECONNRESET|ECONNREFUSED|timeout|Greeting never received|Connection timeout/i.test(
      raw
    );

  if (blockedPort25) {
    return "25번 포트로 SMTP 서버에 연결하지 못했습니다. 클라우드 서버는 스팸 방지로 25번 발신이 막혀 있는 경우가 많습니다. 메일플러그는 smtp.mailplug.co.kr / 포트 465 / SSL 사용으로 저장한 뒤 다시 시도하세요.";
  }
  if (/EAUTH|Invalid login|authentication|535/i.test(raw)) {
    return "SMTP 로그인에 실패했습니다. 계정과 비밀번호를 확인하세요. 메일플러그는 일반 비밀번호가 아니라 앱 비밀번호가 필요할 수 있습니다.";
  }
  if (/ENOTFOUND|getaddrinfo/i.test(raw)) {
    return "SMTP 서버 주소를 찾을 수 없습니다. 서버 주소를 확인하세요.";
  }
  if (
    /ETIMEDOUT|ESOCKET|ECONNRESET|ECONNREFUSED|timeout|Greeting never received|Connection timeout/i.test(
      raw
    )
  ) {
    return "SMTP 서버에 연결하지 못했습니다. 주소·포트·SSL 설정을 확인하세요. 메일플러그는 포트 465 + SSL을 권장합니다.";
  }
  return raw || "메일 발송에 실패했습니다.";
}
