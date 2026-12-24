import { comprehensionImageResponse } from "@/lib/http/comprehensionImageRoute";

export const runtime = "nodejs";

export async function GET(request: Request, { params }: { params: Promise<{ imageId: string }> }) {
  const { imageId } = await params;
  return comprehensionImageResponse(request, imageId);
}
