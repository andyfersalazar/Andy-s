import Nav from './components/Nav'
import Hero from './components/Hero'
import ProcessBio from './components/ProcessBio'
import JourneyMap from './components/JourneyMap'
import TruthSection from './components/TruthSection'
import Requirements from './components/Requirements'
import CostSection from './components/CostSection'
import Checklist from './components/Checklist'
import Calculator from './components/Calculator'
import TwoRoutes from './components/TwoRoutes'
import DiagnosticQuiz from './components/DiagnosticQuiz'
import FirstSteps from './components/FirstSteps'
import Packages from './components/Packages'
import AmccSection from './components/AmccSection'
import FAQ from './components/FAQ'
import Footer from './components/Footer'

export default function App() {
  return (
    <div className="min-h-screen bg-cream-50">
      <Nav />
      <main>
        <Hero />
        <ProcessBio />
        <JourneyMap />
        <TruthSection />
        <Requirements />
        <CostSection />
        <Checklist />
        <Calculator />
        <TwoRoutes />
        <DiagnosticQuiz />
        <FirstSteps />
        <Packages />
        <AmccSection />
        <FAQ />
      </main>
      <Footer />
    </div>
  )
}
