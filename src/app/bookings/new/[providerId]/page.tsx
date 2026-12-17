import { getServerSession } from "next-auth";
import { notFound, redirect } from "next/navigation";
import BookingForm from "@/components/booking/BookingForm";
import { authOptions } from "@/lib/auth";
import { getBookingProviderSummary } from "@/services/booking.service";
import { isUserRole } from "@/types/auth";

export default async function NewBookingPage({
  params,
}: {
  params: Promise<{ providerId: string }>;
}) {
  const { providerId } = await params;
  if (!/^[a-f\d]{24}$/i.test(providerId)) {
    notFound();
  }

  const session = await getServerSession(authOptions);
  if (!session?.user?.id || !isUserRole(session.user.role)) {
    redirect(`/login?callbackUrl=${encodeURIComponent(`/bookings/new/${providerId}`)}`);
  }
  if (session.user.role !== "customer") {
    redirect(`/dashboard/${session.user.role}`);
  }

  const provider = await getBookingProviderSummary(providerId);
  if (!provider) {
    notFound();
  }

  return <BookingForm provider={provider} />;
}
