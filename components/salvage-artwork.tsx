const parts:Record<string,string> = {
  wheels:"wheels", doors:"doors", battery:"battery", engine:"engine"
};

export function SalvageArtwork({part}:{part:string}){
  const src="/art/dock-items/"+(parts[part]??"engine");
  return <img className="salvage-art" draggable={false} src={src+"-256.webp"}
    srcSet={src+"-256.webp 1x, "+src+".webp 2x"} alt=""/>;
}
