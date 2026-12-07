import { useEffect, useRef } from "react";
import { NavLink, useParams } from "react-router-dom";

// Components
import { AnimLetters } from "../../components/atoms";
import { HeaderDuo } from "./components/HeaderDuo";
import { ProjectContent } from "./components/ProjectContent";

// GSAP
import { useGSAP } from "@gsap/react";
import gsap, { Expo, Power3 } from "gsap";

// Data + Types
import { useColorContext } from "../../hooks/useColorContext";
import { usePrismicProject } from "../../hooks/usePrismicProject";
import { usePrismicProjects } from "../../hooks/usePrismicProjects";

export default function Project() {
  const container = useRef<HTMLDivElement>(null);
  const { slug } = useParams<{ slug: string }>();
  const { colors } = useColorContext();
  const { projectData, notFound } = usePrismicProject(slug);
  const { projects } = usePrismicProjects();

  // I need to get the index of the project in the array
  const projectIndex = projects.findIndex((project) => project.slug === slug);
  const nextProjectIndex = (projectIndex + 1) % projects.length;
  const nextProject = projects[nextProjectIndex];

  // The panel lives in Layout: lift it unscoped and unrecorded, so a context revert can't drop it back down
  const hideTransitionPanel = () => {
    gsap.set("#transition_panel", { yPercent: -100 });
  };

  useEffect(() => {
    if (notFound) hideTransitionPanel();
  }, [notFound]);

  // Intro animation
  useGSAP(
    (context) => {
      // Wait for this slug's data: until then the global panel must keep covering the page
      if (projectData?.slug !== slug) return;

      const images = gsap.utils.toArray("img");
      const headerDuos = gsap.utils.toArray(".Project_Header-Duo");
      gsap.killTweensOf([
        ".intro-layer",
        ".Project_intro-paragraph",
        headerDuos,
        "video",
        images,
      ]);

      const tl = gsap.timeline({
        default: { ease: Expo.easeInOut, duration: 0.2 },
      });

      // Reset all elements to initial state
      tl.set(".intro-layer", { yPercent: 0 })
        .set(".Project_intro-paragraph", { opacity: 0, y: 20 })
        .set(headerDuos, { opacity: 0, y: 20, rotate: 5 })
        .set("video", { opacity: 0, yPercent: 10, rotate: 2 })
        .set(images, { opacity: 0, y: 20, rotate: 2 })
        .set(window, { scrollTo: 0 });

      tl.set(".intro-layer", { yPercent: 0 });
      tl.call(() => context.ignore(hideTransitionPanel));
      tl.set(window, { scrollTo: 0 });

      tl.to(".intro-layer", {
        yPercent: 100,
      });

      tl.set("video", { yPercent: 10 });

      tl.to(".Project_intro-paragraph", {
        opacity: 1,
        y: 0,
      });
      tl.to(headerDuos, { opacity: 1, y: 0, rotate: 0, stagger: 0.13 }, "<0.2");
      tl.to(
        "video",
        { opacity: 1, yPercent: 0, rotate: 0, ease: Power3.easeOut },
        "<0.2"
      );
      tl.to(images, { opacity: 1, y: 0, rotate: 0 }, "<0.2");
    },
    { scope: container, dependencies: [slug, projectData] }
  );

  if (notFound) {
    return (
      <div className="h-screen relative px-5 pt-[128px]">
        Project not found
      </div>
    );
  }

  if (!projectData) return null;

  return (
    <div ref={container} className="min-h-screen relative">
      <header className="mb-6 pt-14 md:pt-[240px] px-3 md:px-5">
        <h1 className="font-bold text:2xl md:text-6xl">
          <AnimLetters string={projectData.title} stagger={0.01} delay={0.75} />
        </h1>
        <p className="Project_intro-paragraph opacity-0 md:w-[75%] text-justify md:text-xl mt-6">
          {projectData.introParagraph}
        </p>

        <div className="grid md:grid-cols-6 gap-5 mt-10">
          <HeaderDuo
            idx={0}
            content={projectData.client}
            url={projectData.clientUrl}
          />
          <HeaderDuo idx={1} content={projectData.project} />
          <HeaderDuo
            idx={2}
            content={projectData.websiteName}
            url={projectData.websiteUrl}
          />
        </div>
      </header>
      <ProjectContent data={projectData} />
      {nextProject && (
        <footer className="relative w-full mt-6 md:mt-10 h-[50vh]">
          <NavLink
            className="absolute inset-0 z-10"
            to={`/projects/${nextProject.slug}`}
          />
          <img className="h-full w-full object-cover" src={nextProject.img} />
          <h3 className="absolute inset-0 flex justify-center items-center text-3xl font-semibold text-white">
            NEXT PROJECT
          </h3>
        </footer>
      )}
      <div
        className="intro-layer fixed inset-0 top-0 left-0 shadow-sm"
        style={{ background: colors.secondaryColor }}
      ></div>
    </div>
  );
}
