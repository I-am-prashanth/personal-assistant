"use client";

import { Sora } from "next/font/google";
import "./Dashboard.css";
import DateLine from "@/components/dashboard/DateLine";
import TabBar from "@/components/dashboard/Tabbar";
import ErrorNotice from "@/components/dashboard/ErrorNotice";
import CounterSection from "@/components/dashboard/CounterSection";
import LearningSection from "@/components/dashboard/LearningSection";
import HabitsSection from "@/components/dashboard/HabitsSection";
import { useDashboard } from "./hooks/useDashboard";

// import DateLine from "@/components/DateLine";
// import TabBar from "@/components/TabBar";
// import ErrorNotice from "@/components/ErrorNotice";
// import HabitsSection from "@/components/HabitsSection";
// import CounterSection from "@/components/CounterSection";
// import LearningSection from "@/components/LearningSection";
// import { useDashboard } from "@/hooks/useDashboard";

const sora = Sora({ subsets: ["latin"], weight: ["400", "500", "600", "700"] });

export default function DailyGoalsPage() {
  const { data, error, dismissError, changeHabit, changeCounter, addLearning } = useDashboard();

  return (
    <main className={`${sora.className} app`}>
      
    <header >
        <DateLine />
        <TabBar />
      </header>

      {/* <ErrorNotice message={error} onDismiss={dismissError} /> */}

      <HabitsSection  />

     <CounterSection
        title="Sports"
        
      />

       {/* <CounterSection
        
      /> */}

      <LearningSection />
    </main>
  );
}
