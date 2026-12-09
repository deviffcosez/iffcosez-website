import Image from "next/image";
import YouTubeFacade from "@/components/YouTubeFacade";
import { getPublishedHighlights } from "@/lib/publicHighlights";

// Home page "Highlights" section — blocks are managed in Admin > Highlights.
export default async function HomeHighlights() {
  const highlights = await getPublishedHighlights();
  if (highlights.length === 0) return null;

  return (
    <section className="home-reference-section home-video" aria-label="Highlights">
      <div className="container">
        {highlights.map((item) => (
          <div key={item.id} className="home-highlight">
            <div className="home-investment__intro">
              <div className="home-reference__kicker">Highlights</div>
              <h2>{item.title}</h2>
              {item.subtitle && <p>{item.subtitle}</p>}
            </div>

            {item.media_type === "youtube" && item.youtube_id ? (
              <YouTubeFacade id={item.youtube_id} title={item.title} />
            ) : item.image_url ? (
              <figure className="home-video__photo">
                <Image
                  src={item.image_url}
                  alt={item.image_alt || item.title}
                  width={1280}
                  height={824}
                  sizes="(max-width: 900px) 100vw, 900px"
                />
              </figure>
            ) : null}
          </div>
        ))}
      </div>
    </section>
  );
}
