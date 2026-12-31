import { supabaseAdmin } from "./supabase";

export async function recalculateProfessorRating(
  professorId: number,
): Promise<void> {
  const { data: reviews, error: reviewsError } = await supabaseAdmin
    .from("reviews")
    .select("overall_rating")
    .eq("professor_id", professorId);

  if (reviewsError) throw reviewsError;

  const reviewCount = reviews.length;
  const averageRating =
    reviewCount > 0
      ? reviews.reduce(
          (sum, review) => sum + Number(review.overall_rating),
          0,
        ) / reviewCount
      : 0;

  const { error: updateError } = await supabaseAdmin
    .from("professors")
    .update({ review_count: reviewCount, average_rating: averageRating })
    .eq("id", professorId);

  if (updateError) throw updateError;
}
