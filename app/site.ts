import { headers } from "next/headers";
export async function site() {
  const requested=(await headers()).get("host")?.split(":")[0];
  return {name:"news",origin:"https://news.nexodistrito.lat",indexable:requested==="news.nexodistrito.lat"};
}
