const e=(eventId,version,state,entity="parcel-042",producer="warehouse-A")=>({producer,eventId,entity,version,state});
export const scenarios=[
 {id:"gap",label:"Missing sequence",intro:"Version 3 arrives before the missing version 2. Step forward once to recover the real sequence.",initial:3,events:[e("evt-01",1,"PACKED"),e("evt-01",1,"PACKED"),e("evt-03",3,"DELIVERED"),e("evt-02",2,"IN_TRANSIT")]},
 {id:"order",label:"Duplicate / out of order",intro:"A late retransmission must not roll back an already delivered parcel.",initial:2,events:[e("evt-01",1,"PACKED"),e("evt-03",3,"DELIVERED"),e("evt-02",2,"IN_TRANSIT"),e("evt-01",1,"PACKED")]},
 {id:"collision",label:"Conflicting ID",intro:"One producer reused the same event ID for two different parcels. Neither result is safe to assert.",initial:2,events:[e("evt-01",1,"PACKED"),e("evt-01",1,"PACKED","parcel-043"),e("evt-02",2,"IN_TRANSIT")]},
 {id:"terminal",label:"Terminal correction",intro:"CANCELLED is terminal in these synthetic rules; a later DELIVERED event must not overwrite it.",initial:3,events:[e("evt-01",1,"PACKED"),e("evt-02",2,"CANCELLED"),e("evt-03",3,"DELIVERED")]}
];
