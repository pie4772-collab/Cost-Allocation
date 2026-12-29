import { NextRequest } from "next/server";
import { getSessionUser, requireRole } from "@/lib/auth";
import { jsonOk, handleApiError } from "@/lib/api-utils";
import { getMailSmtpConfig, isMailConfigured, isValidEmail } from "@/lib/mail-config";
import { sendMail } from "@/lib/mail-send";
import { describeSmtpError } from "@/lib/smtp-error";
import { z } from "zod";

const testSchema = z.object({
  to: z.string().email(),
});

export async function POST(request: NextRequest) {
  let smtpPort: number | undefined;
  try {
    const user = await getSessionUser(request);
    if (!user) return handleApiError(new Error("FORBIDDEN"));
    requireRole(user, "Admin");

    const { to } = testSchema.parse(await request.json());
    if (!isValidEmail(to)) throw new Error("올바른 메일 주소를 입력하세요.");

    const config = await getMailSmtpConfig();
    if (!isMailConfigured(config) || !config) {
      throw new Error("메일 서버가 설정되지 않았습니다. 먼저 SMTP 정보를 저장하세요.");
    }
    smtpPort = config.port;

    await sendMail(config, {
      to: [to],
      subject: "[KBI 공동비용] 메일 서버 테스트",
      text: "메일 서버 설정이 정상입니다. 이 메일은 연결 확인용입니다.",
      html: "<p>메일 서버 설정이 정상입니다.</p><p>이 메일은 연결 확인용입니다.</p>",
    });

    return jsonOk({ ok: true, to });
  } catch (error) {
    if (
      error instanceof Error &&
      (error.message === "FORBIDDEN" || error.name === "ZodError")
    ) {
      return handleApiError(error);
    }
    return handleApiError(new Error(describeSmtpError(error, smtpPort)));
  }
}
