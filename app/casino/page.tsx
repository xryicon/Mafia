import {requireUser} from '@/lib/auth';
import Casino from './table';
export const metadata={title:'Casino'};
export default async function Page(){
 await requireUser('/casino');
 return <Casino/>;
}
