import { eq, inArray, or } from "drizzle-orm";
import { db } from "@/db";
import { pet, swipes, user } from "@/db/schema";

// Brise korisnika i sve vezano za njega (u jednoj transakciji).
// ljubimci, slike, matchevi i poruke se brisu automatski (cascade),
// a swipes se brisu ovde rucno jer nemaju cascade.
export async function deleteUserAccount(userId: string) {
  await db.transaction(async (tx) => {
    const pets = await tx
      .select({ id: pet.id })
      .from(pet)
      .where(eq(pet.vlasnikId, userId));

    const petIds = pets.map((p) => p.id);

    if (petIds.length > 0) {
      await tx
        .delete(swipes)
        .where(
          or(
            inArray(swipes.fromPetId, petIds),
            inArray(swipes.toPetId, petIds)
          )
        );
    }

    await tx.delete(user).where(eq(user.id, userId));
  });
}