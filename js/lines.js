// Offline synthetic performances, keyed by subtitle. Local speech handles additional lines.
const shiftLines=[
 ["clinicBackup","Nurse Elena","The lights went out. We need two spare parts for the backup unit."],
 ["clinicCase","Nurse Elena","We have power. Can you bring the sealed case to treatment?"],
 ["clinicDone","Nurse Elena","You made it. The night crew can take over from here."],
 ["hallThanks","Organizer","Thanks again. Everyone has enough water for tonight."],
 ["hallNeed","Organizer","We need two bottles of water. Check the farmhouse kitchen or general store."],
 ["hallOffer","Organizer","Can you leave two bottles for the families staying here?"],
 [
  "breach",
  "Security",
  "A truck hit the public entrance. We have injured staff. Get to the Q2 lobby."
 ],
 [
  "nina",
  "Nina",
  "The ferry left without me. Can you get me back to shore?"
 ],
 [
  "luis",
  "Luis",
  "Thanks for getting me down. I owe you one. Check the workshop for a repair kit."
 ],
 [
  "dispatch",
  "Dispatch",
  "We need the seal from warehouse one. Follow the yellow lane to the water."
 ],
 [
  "doctor",
  "Dr. Lin",
  "Research systems are offline. Restore backup power on B1."
 ],
 [
  "prototype",
  "Dr. Lin",
  "I released the prototype lock. Find a signal trace and bring both to communications."
 ],
 [
  "welcome",
  "Reception",
  "Welcome to Moonskai Labs. We have a prototype demonstration today. Your shift starts in Q1."
 ],
 [
  "lobby",
  "Reception",
  "I was talking to him and then… glass everywhere. He’s by the security desk. Please, go check on him. Mara’s in Administration."
 ],
 [
  "contact",
  "Intruder",
  "Hey! You there!"
 ],
 [
  "search",
  "Intruder",
  "Where did they go?"
 ],
 [
  "mara",
  "Mara",
  "Check in with security next door before you head downstairs."
 ],
 [
  "harbor",
  "Harbor",
  "Both shores are accepting passengers."
 ],
 [
  "escort",
  "Mechanic",
  "I can walk. Lead me to the passenger lift."
 ],
 [
  "freedom",
  "Mechanic",
  "Thanks. I can get upstairs from here."
 ],
 [
  "rescue",
  "Employee",
  "Thanks. I can walk now. I’ll check in with security."
 ],
 [
  "restore",
  "Keeper",
  "The light is back! The channel is open."
 ],
 [
  "arrival",
  "Nina",
  "Thank you. I was afraid nobody would come."
 ],
 [
  "radio",
  "Luis",
  "Radio check."
 ],
["relief","Reception","They got him out of the glass. Thank you. Mara’s in Administration."],
["checks","Security","Visitor checks are running normally. The new service robot is on display by the west wall."],
["desk","Security","Dispatch, come in… I can’t get through. Someone’s hurt beside my desk. Take this radio and vest."],
["thanks","Security","Thank you for helping."],
["firstaid","Security","An employee is hurt beside the right desk. Use a first-aid kit."],
["request","Security","See Mara at reception after the Q1 emergency."],
["standby","Security","Keep moving. I’ll stay by the radio."],
["issue","Security","Intruders entered the service levels. Take a photon field emitter or keep out of sight."],
["ankle","Employee","Wait… don’t pull me up. I can’t put weight on my ankle. There’s a first-aid cabinet on the east wall."],
["hands","Employee","You found a kit. Can you stay with me a second? My hands won’t stop shaking."],
["worker","Crew member","Thank you. I can walk again."],
["worker2","Mechanic","Thank you. I can walk again."],
["back","Mara","Welcome back. How are things downstairs?"],
["network","Dispatch","Network restored. Gate 01 is open."],
["lin","Dispatch","Check in with Dr. Lin on 02."],
["plant","Dispatch","Plant services requests help on B1. Check the pumps and UPS."]
];
// Actor takes may use different wording from the earlier synthetic recordings.
// Keep the subtitle tied to the take selected for that interaction.
const recordedShiftLines=[
  ...shiftLines.filter(([id])=>[
    'nina','arrival','restore','harbor','clinicBackup','clinicCase','clinicDone',
    'hallNeed','hallOffer','hallThanks','dispatch','network','lin','plant',
    'doctor','prototype','worker2','escort','freedom'
  ].includes(id)),
  ['cargoDelivered','Dispatch','Cargo delivered. Meet the pilot by the water.'],
  ['luisMorning','Luis','Morning. Dispatch wants that field kit checked.'],
  ['luisBackup','Luis','The line has power. My lift still needs a backup cell.'],
  ['securityGlass','Security','Get away from the glass! Move to the sides!'],
  ['securityDeskFirstAid','Security','An employee is hurt beside the security desk. Use a first-aid kit.'],
  ['pilotHold','Pilot','Dispatch needs the relief cargo first. Check in with the supervisor at Gate 01.'],
  ['pilotBoard','Pilot','Cargo secured. Speak to me again to board the harbor launch.'],
  ['pilotSignal','Pilot','We received your network signal. Relief cargo secured. Speak to me again to board.'],
  ['reception-impact','Reception','I was talking to him and then… glass everywhere. He’s by the security desk. Please, go check on him. Mara’s in Administration.'],
  ['reception-relief','Reception','They got him out of the glass. Thank you. Mara’s in Administration.'],
  ['employee-ankle','Employee','Wait… don’t pull me up. I can’t put weight on my ankle. There’s a first-aid cabinet on the wall.'],
  ['employee-shaking','Employee','You found a kit. Can you stay with me a second? My hands won’t stop shaking.'],
  ['employee-recovery','Employee','Thank you. I’ll check with Security.'],
  ['crew-greeting','Crew member','Do you need anything for your shift?'],
  ['crew-injured','Mechanic','I’m hurt. Can you grab the first aid for me?'],
  ['evac-west','Crew member','The truck came right through the glass! Check on the employee by Security.'],
  ['evac-first-aid','Mechanic','The first aid kit is beside the public lift.'],
  ['mechanic-lift','Mechanic','Lead me to the passenger lift at the east end of the corridor.'],
  ['quay-directions','Quay mechanic','Head east to Quay Avenue for dock control and marine supplies. The road west is closed.'],
  ['mara-exchange','Mara','The city exchange is down. Can you check on our people below?'],
  ['scott-volunteer','Scott','I’ll look for them.'],
  ['scott-pass','Scott','May I have the access pass, please?'],
  ['scott-emitter','Scott','Do you have a photon emitter?'],
  ['guard-mara','Security','See Mara at reception after checking on the Q1 incident.'],
  ['03_raider_m2_search','Intruder','Come on out, buddy. We just wanna talk.'],
  ['08_rogue_m1_loot','Intruder','Hand over the key card and nobody gets hurt.'],
  ['12_rogue_f2_taunt','Intruder','Smart move would have been staying in the lobby.'],
  ['intruder-alert','Intruder','Get that bastard!'],
  ['intruder-alert-female','Intruder','Get that son of a bitch!']
];
const voiceCast={
  'Nurse Elena':'Zira',Organizer:'Zira',Reception:'Zira',Mara:'Zira',Dispatch:'Zira',Nina:'Zira','Crew member':'Zira',
  Security:'David',Employee:'David',Luis:'David','Dr. Lin':'David',Intruder:'David',
  Mechanic:'David',Keeper:'David',Harbor:'David',Scott:'David','Quay mechanic':'David'
};
