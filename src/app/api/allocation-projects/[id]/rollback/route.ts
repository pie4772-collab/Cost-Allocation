import { NextRequest } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { jsonOk, handleApiError, serializeBigInt } from "@/lib/api-utils";
import { projectRollbackSchema } from "@/lib/validations";
import {
  getProjectRollbackPreview,
  rollbackProjectToStep,
} from "@/lib/services/allocation-service";

type RouteParams = { params: Promise<{ id: string }> };

export async function GET(_request: NextRequest, { params }: RouteParams) {
  try {
    const { id } = await params;
    const preview = await getProjectRollbackPreview(id);
    return jsonOk(serializeBigInt(preview));
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: NextRequest, { params }: RouteParams) {
  try {
    const user = await getSessionUser(request);
    if (!user) return handleApiError(new Error("FORBIDDEN"));

    const { id } = await params;
    const body = projectRollbackSchema.parse(await request.json());
    const result = await rollbackProjectToStep(id, user.id, body.targetStep, {
      allowIssued: body.allowIssued,
      reason: body.reason,
    });

    return jsonOk(serializeBigInt(result));
  } catch (error) {
    return handleApiError(error);
  }
}
