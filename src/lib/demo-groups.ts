export type DemoGroup = {
  slug: string;
  course: "CS 409" | "CS 425";
  name: string;
  detail: string;
  focus: string;
  description: string;
  overlap: number;
  when: string;
  best?: boolean;
  members: { initials: string; name: string; detail: string }[];
};

export const demoGroups: DemoGroup[] = [
  {
    slug: "exam-review-crew", course: "CS 409", name: "Exam Review Crew", detail: "3 of 5 members · Exam review",
    focus: "Exam review", description: "We go over lecture material and past exams two evenings a week. Cameras optional, questions encouraged.",
    overlap: 6, when: "Usually Tue & Thu evenings", best: true,
    members: [
      { initials: "KV", name: "Kaushal Vyas", detail: "Organizer · Central Time" },
      { initials: "ML", name: "Maria Lopez", detail: "Eastern Time" },
      { initials: "DT", name: "Dhruv Thaker", detail: "Pacific Time" },
    ],
  },
  {
    slug: "weekend-web-devs", course: "CS 409", name: "Weekend Web Devs", detail: "4 of 5 members · Homework help",
    focus: "Homework help", description: "A practical weekend group for assignments, debugging, and sharing useful references.",
    overlap: 4, when: "Usually Sat & Sun mornings",
    members: [
      { initials: "JT", name: "Jordan Tran", detail: "Organizer · Central Time" },
      { initials: "SR", name: "Sam Rivera", detail: "Central Time" },
      { initials: "LC", name: "Lee Chen", detail: "Eastern Time" },
      { initials: "BN", name: "Blake Nguyen", detail: "Mountain Time" },
    ],
  },
  {
    slug: "late-night-labs", course: "CS 409", name: "Late-Night Labs", detail: "2 of 4 members · Project discussion",
    focus: "Project discussion", description: "Late-evening project check-ins for planning, code review, and troubleshooting.",
    overlap: 2, when: "Usually Mon & Wed after 9 PM",
    members: [
      { initials: "EW", name: "Emery Wilson", detail: "Organizer · Central Time" },
      { initials: "RM", name: "Riley Morgan", detail: "Central Time" },
    ],
  },
  {
    slug: "night-owl-coders", course: "CS 425", name: "Night Owl Coders", detail: "4 of 5 members · Project discussion",
    focus: "Project discussion", description: "Distributed systems problem-solving and project discussions for night owls.",
    overlap: 5, when: "Usually Wed & Fri evenings", best: true,
    members: [
      { initials: "AP", name: "Alex Patel", detail: "Organizer · Central Time" },
      { initials: "NS", name: "Noah Smith", detail: "Eastern Time" },
      { initials: "KM", name: "Kai Miller", detail: "Central Time" },
      { initials: "ZO", name: "Zoe Ortiz", detail: "Mountain Time" },
    ],
  },
  {
    slug: "distributed-study-hall", course: "CS 425", name: "Distributed Study Hall", detail: "3 of 6 members · Homework help",
    focus: "Homework help", description: "A relaxed study hall for weekly readings, homework, and exam preparation.",
    overlap: 3, when: "Usually Tue & Sun afternoons",
    members: [
      { initials: "AK", name: "Avery Kim", detail: "Organizer · Central Time" },
      { initials: "JD", name: "Jamie Diaz", detail: "Pacific Time" },
      { initials: "TW", name: "Taylor Wu", detail: "Central Time" },
    ],
  },
];

export function getDemoGroup(slug: string) {
  return demoGroups.find((group) => group.slug === slug);
}
