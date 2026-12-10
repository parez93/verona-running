import EventDetailView from "@/components/vr/events/EventDetailView";
import {eventDetailAct} from "@/app/[locale]/(private)/event/actions";
import {notFound} from "next/navigation";

export default async function EventDetailPage({params}: { params: Promise<{ id: string }> }) {
    const {id} = await params;
    const eventId = Number(id);
    if (!Number.isFinite(eventId)) notFound();

    let event;
    try {
        event = await eventDetailAct(eventId);
    } catch {
        notFound();
    }

    return <EventDetailView event={event}/>;
}
