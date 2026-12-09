import type { Metadata } from "next";
import { SubmitButton } from "@/components/submit-button";
import { Logo } from "@/components/logo";
import { saveProfile } from "./actions";

export const metadata: Metadata = { title: "Build your profile" };

const courses = [
  ["CS 409", "The Art of Web Programming"],
  ["CS 425", "Distributed Systems"],
  ["CS 412", "Introduction to Data Mining"],
  ["CS 498", "Cloud Computing Applications"],
];

export default function OnboardingPage() {
  return (
    <main className="onboarding-shell">
      <header className="onboarding-header"><Logo /><span>Step 1 of 2 · Profile</span></header>
      <form className="onboarding-form" action={saveProfile}>
        <section>
          <h1>Build your study profile</h1>
          <p>Choose your courses and preferences. You can change these later.</p>
          <h2>Which courses are you taking?</h2>
          <div className="choice-list">
            {courses.map(([code, title], index) => (
              <label className="choice-row" key={code}>
                <input defaultChecked={index < 2} name="courses" type="checkbox" value={code} />
                <strong>{code}</strong><span>{title}</span>
              </label>
            ))}
          </div>
        </section>
        <aside className="preferences-card">
          <h2>How do you like to study?</h2>
          <div className="field"><label htmlFor="timezone">Your time zone</label><select id="timezone" name="timezone" defaultValue="America/Chicago"><option value="America/Chicago">Central Time</option><option value="America/New_York">Eastern Time</option><option value="America/Denver">Mountain Time</option><option value="America/Los_Angeles">Pacific Time</option></select></div>
          <fieldset><legend>Preferred group size</legend><label><input type="radio" name="groupSize" value="2-3" /> 2–3 people</label><label><input type="radio" name="groupSize" value="4-5" defaultChecked /> 4–5 people</label><label><input type="radio" name="groupSize" value="6+" /> 6+ people</label></fieldset>
          <fieldset><legend>Study style</legend><label><input type="checkbox" name="studyStyles" value="homework_help" defaultChecked /> Homework help</label><label><input type="checkbox" name="studyStyles" value="exam_review" defaultChecked /> Exam review</label><label><input type="checkbox" name="studyStyles" value="project_discussion" /> Project discussion</label></fieldset>
          <SubmitButton pendingLabel="Saving profile…">Continue to availability</SubmitButton>
        </aside>
      </form>
    </main>
  );
}
