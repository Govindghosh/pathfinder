import type {Metadata} from "next"; import "./globals.css";
export const metadata:Metadata={title:"Pathfinder Graph",description:"An explainable skills-to-career graph explorer powered by openCypher.",other:{"codex-preview":"development"},icons:{icon:"/favicon.svg",shortcut:"/favicon.svg"}};
export default function RootLayout({children}:Readonly<{children:React.ReactNode}>){return <html lang="en"><body>{children}</body></html>}
