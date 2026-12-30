import Cursor from './components/Cursor'
import Nav from './components/Nav'
import Hero from './components/Hero'
import About from './components/About'
import Toolkit from './components/Toolkit'
import FeaturedWork, { WorkIntro } from './components/FeaturedWork'
import Contact from './components/Contact'
import { useScrollStack } from './hooks/useScrollStack'
import { HuntProvider } from './components/Hunt'
import { SkinProvider } from './components/Skins'
import { LangProvider } from './useLang'
import './App.css'

export default function App() {
  useScrollStack()

  return (
    <LangProvider>
      <SkinProvider>
        <HuntProvider>
          <Cursor />
          <Nav />
          <main>
            <div data-stack style={{ overflow: 'hidden' }}>
              <Hero />
            </div>
            <div data-stack className="cutLeft">
              <About />
            </div>
            <div data-stack className="cutRight">
              <Toolkit />
            </div>
            <div data-stack="partial" className="cutLeft">
              <WorkIntro />
            </div>
            {/* Sin overflow:hidden: rompería el position:sticky de los bookmarks */}
            <div data-stack>
              <FeaturedWork />
            </div>
            <div data-stack className="cutLeft">
              <Contact />
            </div>
          </main>
        </HuntProvider>
      </SkinProvider>
    </LangProvider>
  )
}