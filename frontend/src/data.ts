export type Role = 'Admin' | 'Team Leader' | 'Staff' | 'Citizen';
export type ComplaintStatus = 'Submitted' | 'Under Review' | 'More Information Required' | 'Approved' | 'Rejected' | 'In Progress' | 'Resolved';
export type TaskStatus = 'Available' | 'Assigned' | 'Claimed' | 'In Progress' | 'Verification Pending' | 'Rework Required' | 'Verified';
export type Complaint = { id: string; title: string; category: string; district: string; area: string; status: ComplaintStatus; priority: 'High' | 'Medium' | 'Low'; date: string; reporter: string; description: string; lat: number; lng: number; image?: string; supporters: number; };
export type Task = { id: string; complaintId: string; title: string; district: string; area: string; assignee: string; status: TaskStatus; due: string; priority: 'High' | 'Medium' | 'Low'; before?: string; after?: string; };
export const districts = ['Karachi Central','Karachi East','Karachi South','Karachi West','Korangi','Malir','Keamari'];
export const users: Record<Role, {name:string; email:string; district?:string; initials:string}> = {
  Admin: {name:'Ayesha Khan',email:'admin@neatcity.pk',initials:'AK'},
  'Team Leader': {name:'Bilal Ahmed',email:'leader@neatcity.pk',district:'Karachi East',initials:'BA'},
  Staff: {name:'Usman Ali',email:'staff@neatcity.pk',district:'Karachi East',initials:'UA'},
  Citizen: {name:'Sara Malik',email:'citizen@neatcity.pk',initials:'SM'}
};
export const initialComplaints: Complaint[] = [
 {id:'NC-2409',title:'Overflowing bin near the neighborhood park',category:'Household waste',district:'Karachi East',area:'Gulshan-e-Iqbal, Block 7',status:'In Progress',priority:'Medium',date:'Dec 24, 3:15 PM',reporter:'Sara Malik',description:'The public bin near the park entrance has been full since yesterday evening.',lat:24.927,lng:67.083,supporters:4},
 {id:'NC-2408',title:'Overflowing garbage near school entrance',category:'Mixed waste',district:'Karachi East',area:'Gulshan-e-Iqbal, Block 13-D',status:'Under Review',priority:'High',date:'Today, 9:42 AM',reporter:'Hina Raza',description:'Garbage has been accumulating beside the school gate since yesterday. It is blocking part of the footpath.',lat:24.923,lng:67.096,supporters:12},
 {id:'NC-2407',title:'Illegal dumping on residential street',category:'Bulk waste',district:'Karachi South',area:'Saddar, Preedy Street',status:'In Progress',priority:'High',date:'Today, 8:18 AM',reporter:'Omar Siddiqui',description:'Several bags and broken furniture have been left at the corner.',lat:24.861,lng:67.027,supporters:8},
 {id:'NC-2406',title:'Missed collection at community bins',category:'Household waste',district:'Korangi',area:'Korangi 4, Sector 36-B',status:'Approved',priority:'Medium',date:'Yesterday, 5:06 PM',reporter:'Mariam Noor',description:'Community bins have not been collected for two days.',lat:24.814,lng:67.132,supporters:5},
 {id:'NC-2405',title:'Construction debris on footpath',category:'Construction',district:'Malir',area:'Model Colony, Jinnah Avenue',status:'Resolved',priority:'Low',date:'Yesterday, 2:31 PM',reporter:'Faraz Khan',description:'Small pile of construction material is narrowing the footpath.',lat:24.891,lng:67.187,supporters:3},
 {id:'NC-2404',title:'Overflowing public bin near bus stop',category:'Mixed waste',district:'Karachi Central',area:'North Nazimabad, Hyderi',status:'Submitted',priority:'Medium',date:'Dec 23, 11:20 AM',reporter:'Sana Iqbal',description:'The bin is full and rubbish has spilled onto the pavement.',lat:24.936,lng:67.039,supporters:6},
 {id:'NC-2403',title:'Waste pile beside drainage channel',category:'Organic waste',district:'Karachi West',area:'Orangi Town, Sector 11',status:'In Progress',priority:'High',date:'Dec 23, 9:45 AM',reporter:'Naveed Akhtar',description:'A recurring pile is blocking the channel edge.',lat:24.963,lng:67.005,supporters:10},
 {id:'NC-2402',title:'Uncollected market waste',category:'Organic waste',district:'Keamari',area:'Sultanabad, Market Road',status:'Resolved',priority:'Medium',date:'Dec 22, 4:11 PM',reporter:'Amina Yusuf',description:'Produce waste left after market closing.',lat:24.888,lng:66.987,supporters:4},
 {id:'NC-2401',title:'Dumping beside park entrance',category:'Bulk waste',district:'Karachi East',area:'PECHS, Block 2',status:'Submitted',priority:'Low',date:'Dec 22, 10:02 AM',reporter:'Danish Raza',description:'Old household items have been left by the park gate.',lat:24.871,lng:67.061,supporters:2}
];
export const initialTasks: Task[] = [
 {id:'TK-118',complaintId:'NC-2407',title:'Clear illegal dumping on Preedy Street',district:'Karachi South',area:'Saddar, Preedy Street',assignee:'Rashid Mahmood',status:'In Progress',due:'Today, 3:00 PM',priority:'High'},
 {id:'TK-117',complaintId:'NC-2403',title:'Remove waste near drainage channel',district:'Karachi West',area:'Orangi Town, Sector 11',assignee:'Nadeem Iqbal',status:'Verification Pending',due:'Today, 1:30 PM',priority:'High',before:'before-demo',after:'after-demo'},
 {id:'TK-116',complaintId:'NC-2406',title:'Collect community bin waste',district:'Korangi',area:'Korangi 4, Sector 36-B',assignee:'Unassigned',status:'Available',due:'Tomorrow, 11:00 AM',priority:'Medium'},
 {id:'TK-115',complaintId:'NC-2405',title:'Clear construction debris',district:'Malir',area:'Model Colony, Jinnah Avenue',assignee:'Usman Ali',status:'Verified',due:'Dec 24, 12:00 PM',priority:'Low'},
 {id:'TK-114',complaintId:'NC-2402',title:'Remove market organic waste',district:'Keamari',area:'Sultanabad, Market Road',assignee:'Kamran Sheikh',status:'Verified',due:'Dec 23, 8:00 PM',priority:'Medium'},
 {id:'TK-113',complaintId:'NC-2408',title:'School entrance waste pickup',district:'Karachi East',area:'Gulshan-e-Iqbal, Block 13-D',assignee:'Usman Ali',status:'Assigned',due:'Today, 4:30 PM',priority:'High'}
];
export const activity = [
 {title:'Task TK-117 submitted for verification',detail:'Nadeem Iqbal · Karachi West',time:'12 min ago',type:'task'},
 {title:'New complaint received',detail:'NC-2408 · Karachi East',time:'38 min ago',type:'report'},
 {title:'Task TK-118 marked in progress',detail:'Rashid Mahmood · Karachi South',time:'1 hr ago',type:'task'},
 {title:'Complaint NC-2405 resolved',detail:'Model Colony, Malir',time:'2 hrs ago',type:'success'}
];
