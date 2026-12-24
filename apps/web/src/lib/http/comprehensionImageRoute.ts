import "server-only";
import { createProductionComprehensionImageController } from "@flow-dev/api/server";
import { auth } from "@/lib/auth/auth";

const PRIVATE_CACHE = "private, no-cache";
const LOCKED_POLICY = "default-src 'none'; sandbox";
const FAILURE_STATUS: Record<string, number> = { session_required: 401, experience_forbidden: 404 };
let controller: ReturnType<typeof createProductionComprehensionImageController> | undefined;

export async function comprehensionImageResponse(request: Request, imageId: string) {
  const session = await auth.api.getSession({ headers: request.headers });
  if (!session) return failure("session_required");
  if (!isImageId(imageId)) return failure("experience_forbidden");
  try {
    const image = await imageController().read({ userId: session.user.id, sessionId: session.session.id }, imageId);
    return new Response(new Uint8Array(image.content), { headers: { "content-type": image.contentType, "content-length": String(image.content.byteLength), "cache-control": PRIVATE_CACHE, "x-content-type-options": "nosniff", "content-security-policy": LOCKED_POLICY } });
  } catch (error) {
    const reason = typeof error === "object" && error !== null && "reason" in error && typeof error.reason === "string" ? error.reason : "service_unavailable";
    return failure(reason);
  }
}

function isImageId(value: string) {
  return /^[\da-f]{8}-[\da-f]{4}-[\da-f]{4}-[\da-f]{4}-[\da-f]{12}$/iu.test(value);
}

function imageController() {
  return (controller ??= createProductionComprehensionImageController());
}

function failure(reason: string) {
  const status = FAILURE_STATUS[reason] ?? 503;
  return Response.json({ error: { reason, message: status === 404 ? "Imagem indisponível" : "Não foi possível processar esta imagem" } }, { status, headers: { "cache-control": "no-store" } });
}
