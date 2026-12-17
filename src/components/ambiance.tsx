import { BlurFade } from "@/components/ui/blur-fade"
import { ParallaxImage } from "@/components/motion"
import { cn } from "@/lib/utils"

/**
 * « L'esprit Grand Air » — section éditoriale : colonne de gauche fixe (titre,
 * manifeste, sommaire) + 4 engagements illustrés qui défilent à droite.
 */

const VALUES = [
  {
    id: "plein-air",
    n: "01",
    kicker: "100 %",
    title: "plein air",
    color: "bg-ciel text-nuit",
    img: "img/samedi-concert-parc.jpg",
    alt: "Concert au coucher du soleil sur la pelouse du parc",
    contain: false,
    text: "Grand Air se vit dehors, du début à la fin. Pas de salle, pas de hangar : la pelouse, les allées et les arbres du parc deviennent le festival. On pique-nique sur l'herbe, on écoute les concerts pendant la golden hour, et les ateliers se font à l'ombre.",
    facts: ["Un parc entier", "Concerts au coucher du soleil", "Pique-nique bienvenu"],
  },
  {
    id: "local",
    n: "02",
    kicker: "100 %",
    title: "local",
    color: "bg-crepuscule text-nuit",
    img: "img/app_totebag.png",
    alt: "Tote bag Grand Air, fabriqué pour le marché des créateurs",
    contain: true,
    text: "Tout ce qu'on vous propose vient d'ici. Sur scène, des groupes lyonnais. Au marché, des créateurs de la région. Dans les food trucks, des cuisiniers du coin. Le festival fait vivre la scène et le savoir-faire locaux.",
    facts: ["5 groupes lyonnais", "30 créateurs", "Food trucks du coin"],
  },
  {
    id: "eco-responsable",
    n: "03",
    kicker: "100 %",
    title: "éco-responsable",
    color: "bg-parc text-white",
    img: "img/app_gobelet.png",
    alt: "Gobelet réutilisable Grand Air",
    contain: true,
    text: "Un festival dans un parc, ça se respecte. Les boissons sont servies dans le gobelet Grand Air, consigné et réutilisable. Des fontaines d'eau gratuites permettent de remplir sa gourde, et des points de tri sont installés sur tout le site.",
    facts: ["Gobelet consigné", "Eau potable gratuite", "Tri sur tout le site"],
  },
  {
    id: "pour-tous",
    n: "04",
    kicker: "Pour",
    title: "tout le monde",
    color: "bg-manche text-white",
    img: "img/pour-tout-le-monde.jpg",
    alt: "Allée du marché dans le parc : familles, enfants, seniors et une personne en fauteuil devant les stands de créateurs, avec la tente des ateliers enfants et la scène ouverte au fond",
    contain: false,
    text: "Grand Air est porté par l'association Les Pieds sur Terre, avec une idée simple : que toute la ville puisse en profiter. Le marché et tout le dimanche sont gratuits, les ateliers enfants aussi. Le site est accessible aux personnes à mobilité réduite, et la scène ouverte accueille qui veut.",
    facts: ["Gratuit en journée", "Ateliers enfants gratuits", "Accès PMR", "Scène ouverte"],
  },
]

export function Ambiance() {
  return (
    <section id="ambiance" className="relative -mt-12 scroll-mt-20 rounded-t-[2.5rem] bg-[#fde7f0] px-5 pt-24 pb-32">
      <div className="mx-auto grid max-w-6xl gap-12 lg:grid-cols-[0.85fr_1.15fr] lg:gap-16">
        {/* Colonne fixe */}
        <div className="lg:sticky lg:top-28 lg:self-start">
          <BlurFade inView>
            <p className="inline-block rounded-full bg-white px-4 py-1 text-sm font-bold uppercase tracking-wider">L'esprit Grand Air</p>
            <h2 className="mt-5 font-display text-5xl leading-[0.95] text-nuit sm:text-6xl">
              Un parc, du vent, et <span className="text-manche">toute la ville</span> invitée.
            </h2>
            <p className="mt-6 text-lg text-nuit/85">
              Grand Air, c'est le festival de l'association <strong>Les Pieds sur Terre</strong>. Pendant deux jours, le parc devient un lieu de fête,
              de rencontre et de création, ouvert à tous les Lyonnais. Il tient sur quatre engagements, qui guident chaque choix,
              de la programmation jusqu'au gobelet.
            </p>
          </BlurFade>
          <nav aria-label="Les engagements" className="mt-8 hidden space-y-2 lg:block">
            {VALUES.map((v) => (
              <a key={v.id} href={`#esprit-${v.id}`} className="group flex items-center gap-4 rounded-2xl px-3 py-2 transition hover:bg-white">
                <span className="font-display text-sm text-nuit/50">{v.n}</span>
                <span className="font-display text-2xl text-nuit transition group-hover:text-manche">
                  {v.kicker} {v.title}
                </span>
              </a>
            ))}
          </nav>
        </div>

        {/* Engagements illustrés */}
        <div className="space-y-10">
          {VALUES.map((v, i) => (
            <BlurFade key={v.id} inView delay={0.05}>
              <article id={`esprit-${v.id}`} className="scroll-mt-28 overflow-hidden rounded-[2.25rem] border-4 border-nuit bg-white shadow-[0_10px_0_#1b1650]">
                <div className={cn("relative", v.color)}>
                  {v.contain ? (
                    <div className="flex h-60 items-center justify-center sm:h-72">
                      <img src={v.img} alt={v.alt} loading="lazy" className="h-full w-full object-contain p-4" />
                    </div>
                  ) : (
                    <ParallaxImage src={v.img} alt={v.alt} className="h-60 sm:h-72" speed={0.1} />
                  )}
                  <div className={cn("absolute top-4 left-4 rounded-2xl border-[3px] border-nuit px-4 py-2 shadow-[0_4px_0_#1b1650]", v.color)}>
                    <p className="font-display text-3xl leading-none sm:text-4xl">
                      {v.kicker} <span className="text-2xl sm:text-3xl">{v.title}</span>
                    </p>
                  </div>
                  <span className="absolute right-5 bottom-3 font-display text-6xl text-white/80 drop-shadow-[0_2px_0_rgba(27,22,80,0.6)]">{v.n}</span>
                </div>
                <div className="p-6 sm:p-8">
                  <p className="text-lg leading-relaxed text-nuit/85">{v.text}</p>
                  <ul className="mt-5 flex flex-wrap gap-2">
                    {v.facts.map((f) => (
                      <li key={f} className={cn("rounded-full px-3 py-1 text-sm font-bold", i % 2 ? "bg-ciel-pale" : "bg-[#fde7f0]")}>
                        {f}
                      </li>
                    ))}
                  </ul>
                </div>
              </article>
            </BlurFade>
          ))}
        </div>
      </div>
    </section>
  )
}
