import {requireUser} from '@/lib/auth';
import {createClient} from '@/lib/supabase/server';
import {Woodcutting} from '@/components/woodcutting';
export const dynamic='force-dynamic';
export const metadata={title:'Woodcutting'};
export default async function Page(){await requireUser('/woodcutting');const r=await(await createClient()).rpc('woodcutting_state');if(r.error||!r.data)throw new Error('Woodcutting could not load. Please refresh.');return <Woodcutting initial={r.data}/>;}
