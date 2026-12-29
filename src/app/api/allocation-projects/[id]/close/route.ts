import { NextRequest } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { jsonOk, handleApiError, serializeBigInt } from "@/lib/api-utils";
import { closeProject, uncloseProject } from "@/lib/services/allocation-service";
import { z } from "zod";

const closeActionSchema = z.object({
  action: z.enum(["close", "unclose"]),
});

type RouteParams = { params: Promise<{ id: string }> };

export async function POST(request: NextRequest, { params }: RouteParams) {
  try {
    const user = await getSessionUser(request);
    if (!user) return handleApiError(new Error("FORBIDDEN"));

    const { id } = await params;
    const { action } = closeActionSchema.parse(await request.json());
    const project =
      action === "unclose"
        ? await uncloseProject(id, user.id)
        : await closeProject(id, user.id);

    return jsonOk(serializeBigInt(project));
  } catch (error) {
    return handleApiError(error);
  }
}
