// Made-up statements, questions about them, and pairs of tasks that are or aren't the same work.
// All of it was written by Claude, so a score here shows that search works. It doesn't show how it does on real people.
/** Who, what work, and their words. A question points to these by position, starting from 0. */
export const SAID: [who: string, work: string, words: string][] = [
  ["Carpenter", "Kitchen cabinets", "Cabinet budhvaar tak pakka"], // 0
  ["Carpenter", "Kitchen cabinets", "Hinges abhi dukaan se nahi aaye"],
  ["Electrician", "Wiring", "Switch kahan lagane hain, customer batayenge"],
  ["Electrician", "Wiring", "Shukravaar ko wiring khatam kar dunga"],
  ["Tailor", "Blouse stitching", "Blouse kal shaam ko mil jayega"],
  ["Tailor", "Blouse stitching", "Machine kharab hai, do din lagenge"], // 5
  ["Plumber", "Bathroom leak", "Pipe badalna padega, washer se nahi hoga"],
  ["Plumber", "Bathroom leak", "Somvaar subah aa jaunga"],
  ["Painter", "Bedroom painting", "Pehle deewar sukhne do, phir doosra coat"],
  ["Painter", "Bedroom painting", "Halka neela rang final hai"],
  ["AC mechanic", "AC servicing", "Gas bharne ke 2500 rupaye lagenge"], // 10
  ["AC mechanic", "AC servicing", "Aaj bahut kaam hai, parso aata hoon"],
  ["Suresh", "Bookshelf", "ಬುಧವಾರದೊಳಗೆ ಖಂಡಿತ ಮುಗಿಸುತ್ತೇನೆ"],
  ["Suresh", "Bookshelf", "ಮರ ಇನ್ನೂ ಬಂದಿಲ್ಲ"],
  ["Tile shop", "Floor tiles", "Tiles ka truck raste mein hai"],
  ["Tile shop", "Floor tiles", "Do dabbe toote hue nikle, badal denge"], // 15
  ["Mason", "Boundary wall", "Cement khatam ho gaya, mangwa dijiye"],
  ["Mason", "Boundary wall", "Baarish ruke tab kaam shuru hoga"],
  ["Printer", "Wedding cards", "Card par naam ki spelling check kar lijiye"],
  ["Printer", "Wedding cards", "500 card shanivaar ko ready"],
  ["Caterer", "Birthday food", "Pachaas logon ka khana, sab shakahari"], // 20
  ["Caterer", "Birthday food", "Advance milega tabhi booking pakki"],
  ["Glass shop", "Shower door", "Handle steel ka hi lagega, plastic ka nahi"],
  ["Glass shop", "Shower door", "Naap lene ravivaar ko aayenge"],
];

type Ask = [question: string, want: number[]];
/** We may tune on these. */
export const TUNE: Ask[] = [
  ["When will the cabinets be ready?", [0]], ["What did the electrician ask about switches?", [2]],
  ["Why is the blouse late?", [5]], ["How much for the AC gas?", [10]], ["Which colour did we choose for the bedroom?", [9]],
  ["What is holding up the carpenter?", [1]], ["tailor ne kya bola", [4, 5]], ["plumber kab aayega", [7]],
  ["कारपेंटर ने कब तक बोला?", [0]], ["टाइल कहाँ हैं?", [14]], ["Were any tiles broken?", [15]],
  ["Does the caterer need money first?", [21]], ["How many guests is the food for?", [20]], ["When will Suresh finish?", [12]],
  ["Why hasn't the bookshelf started?", [13]], ["What do we need to buy for the wall?", [16]],
  ["Is rain delaying anything?", [17]], ["When are the wedding cards ready?", [19]],
  ["What should I check on the cards?", [18]], ["When will they measure the shower door?", [23]],
];
/** Only for reporting. Don't change the search because of something you saw here. */
export const REPORT: Ask[] = [
  ["Which day did the carpenter promise?", [0]], ["What parts are missing for the kitchen?", [1]],
  ["Where should the switches go?", [2]], ["When does the wiring finish?", [3]], ["When do I get my blouse?", [4]],
  ["Whose machine is broken?", [5]], ["Can the leak be fixed with a washer?", [6]], ["Which morning is the plumber coming?", [7]],
  ["Why can't they paint the second coat yet?", [8]], ["light blue paint", [9]], ["AC ka kharcha kitna", [10]],
  ["When is the AC man coming?", [11]], ["बुकशेल्फ कब बनेगी?", [12]], ["Has the wood arrived?", [13]],
  ["Where is the delivery of tiles?", [14]], ["damaged boxes", [15]], ["Who ran out of cement?", [16]],
  ["When can the mason begin?", [17]], ["spelling of the names", [18]], ["How many invitations did we order?", [19]],
  ["Is the party food vegetarian?", [20]], ["What makes the catering booking certain?", [21]],
  ["What metal is the shower handle?", [22]], ["Which day is the glass shop visiting?", [23]],
  ["बिजली वाले ने क्या पूछा?", [2]], ["ಬಡಗಿ ಯಾವ ದಿನ ಹೇಳಿದರು?", [0]], ["பிளம்பர் எப்போது வருவார்?", [7]],
  ["దర్జీ ఎందుకు ఆలస్యం?", [5]], ["রঙের মিস্ত্রি কোন রং বলেছে?", [9]], ["दीवार का काम कब शुरू होगा?", [17]],
];

/** Nothing on the board answers these, so search should find nothing. */
export const NOTHING = {
  tune: ["What is the weather in Delhi?", "Who won the cricket match?", "What is my bank balance?", "Which film should I watch?",
    "क्या ट्रेन समय पर है?", "When does the dentist open?", "Did my passport arrive?", "How do I cook rice?"],
  report: ["What time is the flight?", "Who is the prime minister?", "मेरा फ़ोन कहाँ है?", "Is the gym open today?",
    "What did the doctor say?", "How much is petrol?", "ಇವತ್ತು ರಜೆ ಇದೆಯಾ?", "Who called about the loan?"],
};

export const SAME: [string, string][] = [
  ["Kitchen cabinets", "Modular kitchen cupboards"], ["Wiring", "Electrical wiring"], ["Blouse stitching", "Blouse silai"],
  ["Bathroom leak", "Leaking pipe in bathroom"], ["Bedroom painting", "Paint the bedroom"], ["AC servicing", "AC service"],
  ["Bookshelf", "Book rack"], ["Floor tiles", "Tiles for the floor"], ["Boundary wall", "Compound wall"],
  ["Wedding cards", "Wedding invitations"], ["Birthday food", "Catering for the birthday"], ["Shower door", "Glass door for shower"],
  ["Sofa repair", "Sofa theek karna"], ["Water tank cleaning", "Paani ki tanki ki safai"], ["Gate welding", "Weld the main gate"],
  ["Curtains", "Parde"], ["Bike repair", "Motorcycle repair"], ["Window grill", "Khidki ki grill"], ["Laptop repair", "Fix the laptop"],
  ["School uniform", "Uniform for school"], ["Garden cleaning", "Clean up the garden"], ["Mattress delivery", "Gadda delivery"],
  ["Door lock", "Darwaze ka taala"], ["Fridge repair", "Refrigerator repair"], ["False ceiling", "POP ceiling"],
];
export const DIFFERENT: [string, string][] = [
  ["Kitchen cabinets", "Kitchen sink"], ["Wiring", "Switch positions"], ["Blouse stitching", "Trouser stitching"],
  ["Bathroom leak", "Bathroom tiles"], ["Bedroom painting", "Kitchen painting"], ["AC servicing", "AC installation in office"],
  ["Bookshelf", "Shoe rack"], ["Floor tiles", "Wall tiles"], ["Boundary wall", "Wall paint"], ["Wedding cards", "Wedding food"],
  ["Birthday food", "Birthday cake"], ["Shower door", "Main door"], ["Sofa repair", "Sofa delivery"],
  ["Water tank cleaning", "Water pump repair"], ["Gate welding", "Gate painting"], ["Curtains", "Curtain rods"],
  ["Bike repair", "Car repair"], ["Window grill", "Window glass"], ["Laptop repair", "Phone repair"],
  ["School uniform", "School bus fees"], ["Garden cleaning", "House cleaning"], ["Mattress delivery", "Bed delivery"],
  ["Door lock", "Door polish"], ["Fridge repair", "Fridge delivery"], ["False ceiling", "Ceiling fan"],
];
