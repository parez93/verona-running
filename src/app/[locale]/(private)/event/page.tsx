import EventsBrowser from "@/components/vr/events/EventsBrowser";
import {eventsCatalogAct} from "@/app/[locale]/(private)/event/actions";

export default async function EventsPage() {
    const events = await eventsCatalogAct();
    return <EventsBrowser events={events}/>;
}
