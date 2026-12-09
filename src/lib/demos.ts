import type { Invitation, Package } from '../types';

const NL = String.fromCharCode(10);

export function plusDays(n: number) {
  const d = new Date();
  d.setDate(d.getDate() + n);
  const p = (x: number) => String(x).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

export const DEFAULT_PACKAGES: Package[] = [
  {
    name: 'Classic',
    price: 999,
    features: ['Surprise envelope opening', 'Premium invitation card', 'Live countdown', 'Google Maps & Save the Date', 'WhatsApp RSVP & wishes', 'Background music'],
  },
  {
    name: 'Premium',
    price: 1999,
    popular: true,
    features: ['Everything in Classic', 'Couple / family photos', 'Photo gallery slideshow', 'Personalised link for every guest', 'HD image + print PDF + QR code', 'Event schedule (Haldi, Sangeet…)'],
  },
  {
    name: 'Royal',
    price: 3499,
    features: ['Everything in Premium', 'Telugu / Hindi invitation', 'Your own song as music', 'Unlimited changes till the event', 'Guest list sending support', 'Priority same-day delivery'],
  },
];

type Demo = { key: string; title: string; blurb: string; cover: string; inv: Partial<Invitation> };

/** Ready-made sample invitations — used by the showcase page and to seed the admin. */
export function demos(): Demo[] {
  return [
    {
      key: 'wedding',
      title: 'Royal Telugu Wedding',
      blurb: 'Maroon & gold · rose petals · gallery',
      cover: 'demo/couple1.jpg',
      inv: {
        type: 'wedding', theme: 'royal', lang: 'en',
        hostA: { name: 'Priya', photo: 'demo/bride.jpg', parents: 'D/o Sri Venkat Rao & Smt. Lakshmi', family: 'Kommineni', grand: 'Granddaughter of Late Sri Ramaiah & Smt. Seethamma', bio: 'The creative soul of the duo — loves Carnatic music, sketching and long drives.' },
        hostB: { name: 'Rahul', photo: 'demo/groom.jpg', parents: 'S/o Sri Suresh Sharma & Smt. Anitha', family: 'Sharma', bio: 'Software engineer, cricket fan and the planner — always with a plan and a backup plan.' },
        blessing: '|| Sri Venkateswara Prasanna ||',
        headline: 'Together with their families',
        message: 'With the divine blessings of the Almighty and our elders, we cordially invite you and your family to grace the auspicious occasion of the marriage of our beloved children. Your gracious presence and heartfelt blessings will make this day complete.',
        invitedBy: "With love,\nRahul & Priya's Family",
        date: plusDays(26), time: '10:30', timeLabel: 'Muhurtham',
        venueName: 'Sri Convention Hall', venueAddress: 'Road No. 10, Banjara Hills, Hyderabad',
        hostPhone: '9876543210', dressCode: 'Traditional Indian attire', hashtag: '#PriyaWedsRahul',
        liveUrl: 'https://www.youtube.com/live',
        contacts: [
          { id: 'c1', name: 'Ravi Kommineni', role: 'Bride’s brother · travel & stay', phone: '9876543210' },
          { id: 'c2', name: 'Suresh Sharma', role: 'Groom’s father', phone: '9876543211' },
        ],
        info: [
          { id: 'i1', icon: '🚗', title: 'Parking', text: 'Valet parking is available at the convention hall.' },
          { id: 'i2', icon: '🏨', title: 'Stay', text: 'Rooms are booked at Hotel Daspalla for outstation guests.' },
          { id: 'i3', icon: '🍽️', title: 'Food', text: 'Traditional Andhra lunch after the Muhurtham.' },
          { id: 'i4', icon: '🎁', title: 'Gifts', text: 'Your blessings are the only gift we need.' },
        ],
        gallery: ['demo/couple1.jpg', 'demo/couple2.jpg', 'demo/couple3.jpg'],
        events: [
          { id: 'e1', title: 'Haldi & Mehendi', date: plusDays(24), time: '16:00', venue: 'Bride’s Residence, Jubilee Hills', note: 'An afternoon of turmeric, henna and laughter', dress: 'Yellow & green' },
          { id: 'e2', title: 'Sangeet Night', date: plusDays(25), time: '19:00', endTime: '23:00', venue: 'Sri Convention Hall, Banjara Hills', note: 'A spirited night of song, dance and dhol', dress: 'Indo-western' },
          { id: 'e3', title: 'Wedding (Muhurtham)', date: plusDays(26), time: '10:30', venue: 'Sri Convention Hall, Banjara Hills', note: 'The sacred seven vows under the floral mandap', dress: 'Traditional' },
          { id: 'e4', title: 'Reception', date: plusDays(26), time: '19:30', venue: 'Sri Convention Hall, Banjara Hills', note: 'Dinner, music and blessings for the newlyweds' },
        ],
        story: [
          { id: 's1', emoji: '💌', title: 'Where it all began', when: '2019', text: 'A college fest, one shared umbrella and a conversation that never ended.' },
          { id: 's2', emoji: '☕', title: 'Best friends first', when: '2020', text: 'Endless chai, late-night calls and dreams shared across two cities.' },
          { id: 's3', emoji: '💍', title: 'The proposal', when: '2025', text: 'On the steps of Golconda at sunset, he asked — and she said yes!' },
          { id: 's4', emoji: '🌸', title: 'Our forever', text: 'With our families’ blessings, we now begin our forever.' },
        ],
        families: [
          { id: 'f1', title: 'Bride’s Family', members: ['Sri Venkat Rao Kommineni', 'Smt. Lakshmi Kommineni'].join(NL) },
          { id: 'f2', title: 'Groom’s Family', members: ['Sri Suresh Sharma', 'Smt. Anitha Sharma'].join(NL) },
        ],
        wishes: [
          { id: 'w1', name: 'Uncle Ramesh', text: 'Wishing you both a lifetime of love, laughter and togetherness. God bless!' },
          { id: 'w2', name: 'Kavya (best friend)', text: 'From college friends to forever — so happy for you two! ❤️' },
        ],
        opening: 'book', reveal: 'scroll',
        rsvpEnabled: true, rsvpBy: plusDays(18), effects: true, music: 'melody',
      },
    },
    {
      key: 'birthday',
      title: 'First Birthday Bash',
      blurb: 'Midnight & gold · balloons · confetti',
      cover: 'demo/baby.jpg',
      inv: {
        type: 'birthday', theme: 'midnight', lang: 'en',
        hostA: { name: 'Aarav', photo: 'demo/baby.jpg', parents: 'Son of Kiran & Sneha Reddy' },
        age: '1st Birthday',
        blessing: '', headline: 'With joy in our hearts',
        message: 'Cake, laughter, games and lots of love — come celebrate our little prince’s very first birthday with us!',
        invitedBy: 'With love,\nKiran & Sneha',
        date: plusDays(12), time: '18:30', timeLabel: 'Time',
        venueName: 'The Park Banquet', venueAddress: 'Gachibowli, Hyderabad',
        hostPhone: '9876543210',
        events: [
          { id: 'b1', title: 'Cake Cutting', date: plusDays(12), time: '19:00' },
          { id: 'b2', title: 'Dinner', date: plusDays(12), time: '20:00' },
        ],
        gallery: [], rsvpEnabled: true, effects: true, music: 'birthday',
      },
    },
    {
      key: 'housewarming',
      title: 'గృహప్రవేశం (Telugu)',
      blurb: 'Temple red · diyas & marigolds · Telugu',
      cover: 'demo/family.jpg',
      inv: {
        type: 'housewarming', theme: 'temple', lang: 'te',
        hostA: { name: 'Ramesh & Family', photo: 'demo/family.jpg', family: 'శ్రీ నిలయం' },
        blessing: '|| శ్రీ గణేశాయ నమః ||', headline: 'సాదర ఆహ్వానం',
        message: 'భగవంతుని కృపతో మా నూతన గృహప్రవేశ మహోత్సవానికి మీరు సకుటుంబ సమేతంగా విచ్చేసి మమ్మల్ని ఆశీర్వదించవలసిందిగా ఆహ్వానిస్తున్నాము.',
        invitedBy: 'ప్రేమతో,\nరమేష్ & కుటుంబం',
        date: plusDays(33), time: '06:45', timeLabel: 'ముహూర్తం',
        venueName: 'Sri Nilayam', venueAddress: 'Plot 24, Kompally, Hyderabad',
        hostPhone: '9876543210',
        contacts: [{ id: 'c1', name: 'రమేష్', role: 'దారి కోసం', phone: '9876543210' }],
        info: [
          { id: 'i1', icon: '🍽️', title: 'భోజనం', text: 'వ్రతం తర్వాత భోజన ఏర్పాట్లు ఉన్నాయి.' },
          { id: 'i2', icon: '🚗', title: 'పార్కింగ్', text: 'ఇంటి ముందు పార్కింగ్ సౌకర్యం ఉంది.' },
        ],
        events: [
          { id: 'h1', title: 'Ganapathi Pooja', date: plusDays(33), time: '06:00' },
          { id: 'h2', title: 'Satyanarayana Vratham', date: plusDays(33), time: '09:00' },
          { id: 'h3', title: 'Lunch', date: plusDays(33), time: '12:30' },
        ],
        gallery: [], rsvpEnabled: true, effects: true, music: 'melody',
      },
    },
    {
      key: 'engagement',
      title: 'Sage Garden Engagement',
      blurb: 'Light pastel · hearts · scratch card',
      cover: 'demo/couple2.jpg',
      inv: {
        type: 'engagement', theme: 'sage', lang: 'en',
        hostA: { name: 'Ananya', photo: 'demo/bride.jpg', parents: 'D/o Sri Mohan & Smt. Kavitha' },
        hostB: { name: 'Vikram', photo: 'demo/groom.jpg', parents: 'S/o Sri Prakash & Smt. Radha' },
        blessing: '|| Sri Ganeshaya Namaha ||', headline: 'Together with their families',
        message: 'She said yes! 💍 Come celebrate the start of our forever with an evening of love, laughter and good food.',
        invitedBy: 'With love,\nAnanya & Vikram',
        date: plusDays(40), time: '19:00', timeLabel: 'Time',
        venueName: 'Taj Krishna', venueAddress: 'Banjara Hills, Hyderabad',
        hostPhone: '9876543210', gallery: ['demo/couple2.jpg', 'demo/couple3.jpg'],
        events: [
          { id: 'g1', title: 'Ring Ceremony', date: plusDays(40), time: '19:00', note: 'Exchange of rings and blessings' },
          { id: 'g2', title: 'Dinner', date: plusDays(40), time: '20:30', note: 'Good food, music and celebrations' },
        ],
        scratchReveal: true, rsvpEnabled: true, effects: true, music: 'love',
      },
    },
    {
      key: 'anniversary',
      title: '25th Wedding Anniversary',
      blurb: 'Ivory & gold · silver jubilee · love story',
      cover: 'demo/couple3.jpg',
      inv: {
        type: 'anniversary', theme: 'ivory', lang: 'en',
        hostA: { name: 'Lakshmi', parents: 'Our dearest Amma' },
        hostB: { name: 'Srinivas', parents: 'Our dearest Nanna' },
        age: '25 Years Together',
        blessing: '|| Sri Rama Jayam ||', headline: 'Celebrating a silver jubilee of love',
        message: 'Twenty-five years of love, laughter and togetherness. Please join us as we celebrate the silver jubilee of our beloved parents with an evening of blessings, memories and dinner.',
        invitedBy: 'With love,' + NL + 'Sravya & Karthik',
        date: plusDays(21), time: '19:00', timeLabel: 'Time',
        venueName: 'Novotel Convention Centre', venueAddress: 'HITEC City, Hyderabad',
        hostPhone: '9876543210', hashtag: '#25YearsOfLakshmiSrinivas',
        story: [
          { id: 'a1', emoji: '💍', title: 'The wedding', when: '2001', text: 'An arranged match that became the greatest love story we know.' },
          { id: 'a2', emoji: '👨‍👩‍👧‍👦', title: 'Our family', when: '2003', text: 'Two children, countless sacrifices and a home full of joy.' },
          { id: 'a3', emoji: '🌹', title: 'Still holding hands', when: '2026', text: '25 years on, still each other’s first call and favourite person.' },
        ],
        events: [
          { id: 'an1', title: 'Vow Renewal', date: plusDays(21), time: '19:00', note: 'Garlands, blessings and a few happy tears' },
          { id: 'an2', title: 'Cake Cutting', date: plusDays(21), time: '19:45' },
          { id: 'an3', title: 'Dinner', date: plusDays(21), time: '20:15', note: 'Music, memories and a family feast' },
        ],
        gallery: ['demo/couple3.jpg', 'demo/couple2.jpg'], reveal: 'scroll', rsvpEnabled: true, effects: true, music: 'piano',
      },
    },
    {
      key: 'naming',
      title: 'Barasala · Naming Ceremony',
      blurb: 'Peacock blue · royal book · stars',
      cover: 'demo/baby.jpg',
      inv: {
        type: 'naming', theme: 'peacock', lang: 'en', opening: 'book',
        hostA: { name: 'Baby Reddy', photo: 'demo/baby.jpg', parents: 'Son of Kiran & Sneha Reddy' },
        blessing: '|| Sri Ganeshaya Namaha ||', headline: 'With the blessings of our elders',
        message: 'With the blessings of the Almighty, we invite you and your family to the naming ceremony (Barasala) of our little one. Kindly bless our baby with your presence.',
        invitedBy: 'With love,\nKiran & Sneha Reddy',
        date: plusDays(16), time: '10:15', timeLabel: 'Muhurtham',
        venueName: 'Reddy Residence', venueAddress: 'Kondapur, Hyderabad',
        hostPhone: '9876543210',
        families: [{ id: 'nf1', title: 'Grandparents', members: ['Sri Venkat Reddy & Smt. Padma', 'Sri Prasad & Smt. Kalyani'].join(NL) }],
        events: [
          { id: 'n1', title: 'Pooja', date: plusDays(16), time: '09:30' },
          { id: 'n2', title: 'Naming (Barasala)', date: plusDays(16), time: '10:15', note: 'The big name reveal!' },
          { id: 'n3', title: 'Cradle Ceremony', date: plusDays(16), time: '11:00' },
          { id: 'n4', title: 'Lunch', date: plusDays(16), time: '12:30' },
        ],
        gallery: [], reveal: 'scroll', rsvpEnabled: true, effects: true, music: 'lullaby',
      },
    },
    {
      key: 'halfsaree',
      title: 'Half Saree Ceremony',
      blurb: 'Blush rose · royal book · petals',
      cover: '',
      inv: {
        type: 'halfsaree', theme: 'blush', lang: 'en', opening: 'book',
        hostA: { name: 'Sri Harika', parents: 'D/o Sri Ravi Kumar & Smt. Anitha', grand: 'Granddaughter of Sri Narayana & Smt. Kamala' },
        blessing: '|| శ్రీ వేంకటేశ్వర ప్రసన్న ||', headline: 'With joy and pride',
        message: 'With the blessings of the Almighty and our elders, we cordially invite you and your family to the Half Saree ceremony of our beloved daughter. Kindly grace the occasion and bless her with your love.',
        invitedBy: 'With love,\nRavi Kumar & Anitha',
        date: plusDays(19), time: '11:00', timeLabel: 'Muhurtham',
        venueName: 'Sri Sai Function Hall', venueAddress: 'Dilsukhnagar, Hyderabad',
        hostPhone: '9876543210', dressCode: 'Traditional', hashtag: '#HarikaHalfSaree',
        contacts: [{ id: 'c1', name: 'Ravi Kumar', role: 'Father', phone: '9876543210' }],
        info: [
          { id: 'i1', icon: '👶', title: 'Kids', text: 'Little ones are most welcome — there’s a mehendi corner for girls!' },
          { id: 'i2', icon: '🍽️', title: 'Lunch', text: 'Lunch will be served after the ceremony.' },
          { id: 'i3', icon: '📸', title: 'Photos', text: 'Share your photos with #HarikaHalfSaree' },
        ],
        events: [
          { id: 'hs1', title: 'Mangala Snanam', date: plusDays(19), time: '07:00', venue: 'Our residence' },
          { id: 'hs2', title: 'Pasupu Kumkuma', date: plusDays(19), time: '09:30', dress: 'Yellow' },
          { id: 'hs3', title: 'Half Saree Ceremony', date: plusDays(19), time: '11:00', note: 'Our daughter wears her first half saree, gifted by her maternal uncle', dress: 'Pink & gold' },
          { id: 'hs4', title: 'Lunch', date: plusDays(19), time: '13:00' },
        ],
        gallery: [], reveal: 'scroll', rsvpEnabled: true, effects: true, music: 'festive',
      },
    },
    {
      key: 'dhoti',
      title: 'Dhoti Ceremony',
      blurb: 'Royal maroon · marigolds · scratch reveal',
      cover: '',
      inv: {
        type: 'dhoti', theme: 'royal', lang: 'en',
        hostA: { name: 'Chi. Sai Charan', parents: 'S/o Sri Mahesh & Smt. Swapna' },
        blessing: '|| Sri Ganeshaya Namaha ||', headline: 'With joy and pride',
        message: 'With the blessings of the Almighty and our elders, we cordially invite you and your family to the Dhoti ceremony of our beloved son. Kindly grace the occasion and bless him.',
        invitedBy: 'With love,\nMahesh & Swapna',
        date: plusDays(23), time: '10:30', timeLabel: 'Muhurtham',
        venueName: 'Kalyani Gardens', venueAddress: 'Kukatpally, Hyderabad',
        hostPhone: '9876543210',
        events: [
          { id: 'd1', title: 'Mangala Snanam', date: plusDays(23), time: '08:00' },
          { id: 'd2', title: 'Dhoti Ceremony', date: plusDays(23), time: '10:30', note: 'Pancha & kanduva presented by the maternal uncle', dress: 'Cream & gold' },
          { id: 'd3', title: 'Lunch', date: plusDays(23), time: '12:30' },
        ],
        gallery: [], reveal: 'scratch', scratchReveal: true, rsvpEnabled: true, effects: true, music: 'festive',
      },
    },
    {
      key: 'seemantham',
      title: 'సీమంతం (Telugu)',
      blurb: 'Ivory · bangles & blessings · Telugu',
      cover: '',
      inv: {
        type: 'seemantham', theme: 'ivory', lang: 'te',
        hostA: { name: 'శ్రావణి', parents: 'W/o శ్రీ అరుణ్' },
        hostB: { name: 'అరుణ్' },
        blessing: '|| శ్రీ గణేశాయ నమః ||', headline: 'సాదర ఆహ్వానం',
        message: 'భగవంతుని కృపతో మా ఇంట జరుగు సీమంత మహోత్సవానికి మీరు సకుటుంబంగా విచ్చేసి, తల్లిని మరియు పుట్టబోయే బిడ్డను ఆశీర్వదించవలసిందిగా ఆహ్వానిస్తున్నాము.',
        invitedBy: 'ప్రేమతో,\nఅరుణ్ & శ్రావణి కుటుంబం',
        date: plusDays(14), time: '10:00', timeLabel: 'ముహూర్తం',
        venueName: 'Sri Lakshmi Nilayam', venueAddress: 'Madhapur, Hyderabad',
        hostPhone: '9876543210',
        events: [
          { id: 's1', title: 'Gajulu (Bangle) Ceremony', date: plusDays(14), time: '10:00', dress: 'Green' },
          { id: 's2', title: 'Seemantham', date: plusDays(14), time: '11:00' },
          { id: 's3', title: 'Lunch', date: plusDays(14), time: '12:30' },
        ],
        gallery: [], reveal: 'scroll', rsvpEnabled: true, effects: true, music: 'lullaby',
      },
    },
    {
      key: 'upanayanam',
      title: 'Upanayanam',
      blurb: 'Temple red · royal book · diyas',
      cover: '',
      inv: {
        type: 'upanayanam', theme: 'temple', lang: 'en', opening: 'book',
        hostA: { name: 'Chi. Aditya Sarma', parents: 'S/o Sri Venkata Sastry & Smt. Gayatri', grand: 'Grandson of Brahmasri Ramachandra Sastry' },
        blessing: '|| Om Sri Gurubhyo Namaha ||', headline: 'With the blessings of our Kula Devata',
        message: 'With the blessings of our Kula Devata and elders, we cordially invite you and your family to the Upanayanam (sacred thread ceremony) of our son. Kindly grace the occasion and bless the Vatuvu.',
        invitedBy: 'With respects,\nVenkata Sastry & Gayatri',
        date: plusDays(30), time: '09:12', timeLabel: 'Muhurtham',
        venueName: 'Sringeri Sankara Mutt Hall', venueAddress: 'Nallakunta, Hyderabad',
        hostPhone: '9876543210', dressCode: 'Traditional (pancha / saree)',
        liveUrl: 'https://www.youtube.com/live',
        contacts: [{ id: 'c1', name: 'Venkata Sastry', role: 'Father of the Vatuvu', phone: '9876543210' }],
        info: [
          { id: 'i1', icon: '🍽️', title: 'Bhojanam', text: 'Traditional lunch served on banana leaf after Bhiksha.' },
          { id: 'i2', icon: '🚗', title: 'Parking', text: 'Parking available inside the Mutt premises.' },
        ],
        events: [
          { id: 'u1', title: 'Udakashanti', date: plusDays(29), time: '17:00' },
          { id: 'u2', title: 'Upanayanam', date: plusDays(30), time: '09:12', note: 'Yagnopaveetha dharana', dress: 'Traditional' },
          { id: 'u3', title: 'Brahmopadesam', date: plusDays(30), time: '10:00' },
          { id: 'u4', title: 'Bhiksha', date: plusDays(30), time: '11:00' },
          { id: 'u5', title: 'Lunch', date: plusDays(30), time: '12:30' },
        ],
        gallery: [], reveal: 'scroll', rsvpEnabled: true, effects: true, music: 'melody',
      },
    },
  ];
}
