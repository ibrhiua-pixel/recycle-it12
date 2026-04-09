import React, { useState } from "react";
import { 
  Search, BookOpen, ChevronRight, Play, Info, ArrowRight, Loader2, 
  CheckCircle2, XCircle, Trophy, X, Video, Download 
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { cn } from "../lib/utils";
import { GoogleGenAI } from "@google/genai";
import { auth, db } from "../firebase";
import { doc, updateDoc, increment } from "firebase/firestore";
import { toast } from "sonner";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || "" });

interface QuizQuestion {
  question: string;
  options: string[];
  correctAnswer: number;
}

const categories = ["All", "E-Waste", "Plastic", "Metal", "Glass", "Paper", "Organic", "Textiles"];

const articles = [
  {
    id: 1,
    title: "The Hidden Value in Your Old Smartphones",
    category: "E-Waste",
    image: "https://picsum.photos/seed/phone/800/600",
    readTime: "5 min read",
    content: "Modern smartphones contain precious metals like gold, silver, and palladium. Recycling just one million smartphones can recover over 35,000 lbs of copper, 772 lbs of silver, 75 lbs of gold, and 33 lbs of palladium.",
  },
  {
    id: 2,
    title: "Plastic Recycling: The PET Revolution",
    category: "Plastic",
    image: "https://picsum.photos/seed/plastic/800/600",
    readTime: "6 min read",
    content: "PET (Polyethylene terephthalate) is one of the most commonly recycled plastics. It can be transformed into everything from new bottles to polyester clothing and carpet. Learn how to identify the #1 symbol on your containers.",
  },
  {
    id: 3,
    title: "Metals: The Infinite Resource",
    category: "Metal",
    image: "https://picsum.photos/seed/metal/800/600",
    readTime: "4 min read",
    content: "Unlike plastic, metals can be recycled indefinitely without losing their properties. Aluminum recycling saves 95% of the energy needed to make new aluminum from raw ore.",
  },
  {
    id: 4,
    title: "Paper & Cardboard: Closing the Loop",
    category: "Paper",
    image: "https://picsum.photos/seed/paper/800/600",
    readTime: "5 min read",
    content: "Recycling paper saves trees, water, and energy. One ton of recycled paper can save 17 trees, 7,000 gallons of water, and 4,000 kilowatts of energy. Make sure your cardboard is flattened and free of food waste.",
  },
  {
    id: 5,
    title: "Glass: The Infinite Recyclable",
    category: "Glass",
    image: "https://picsum.photos/seed/glass/800/600",
    readTime: "4 min read",
    content: "Glass can be recycled endlessly without any loss in purity or quality. Over a ton of natural resources are saved for every ton of glass recycled. It's one of the most efficient recycling processes we have.",
  },
  {
    id: 6,
    title: "Composting: Nature's Way of Recycling",
    category: "Organic",
    image: "https://picsum.photos/seed/compost/800/600",
    readTime: "7 min read",
    content: "Organic waste, like food scraps and yard trimmings, makes up about 30% of what we throw away. Composting these materials keeps them out of landfills where they release methane, and creates nutrient-rich soil instead.",
  },
  {
    id: 7,
    title: "Fashion Forward: Recycling Textiles",
    category: "Textiles",
    image: "https://picsum.photos/seed/textile/800/600",
    readTime: "6 min read",
    content: "The fashion industry is one of the largest polluters. Recycling textiles reduces the need for new fiber production, saving water and energy. Old clothes can be turned into insulation, carpet padding, or even new garments.",
  },
  {
    id: 8,
    title: "Hazardous Waste: Handle with Care",
    category: "Hazardous",
    image: "https://picsum.photos/seed/hazard/800/600",
    readTime: "8 min read",
    content: "Batteries, paint, and chemicals shouldn't go in your regular bin. They contain toxic substances that can leak into the soil and water. Learn how to find local hazardous waste collection events.",
  },
  {
    id: 9,
    title: "The Future of Bio-Plastics",
    category: "Plastic",
    image: "https://picsum.photos/seed/bioplastic/800/600",
    readTime: "5 min read",
    content: "Bio-plastics made from corn starch or sugarcane are emerging as alternatives to traditional petroleum-based plastics. However, they require specific industrial composting conditions to break down correctly.",
  },
  {
    id: 10,
    title: "Solar Panel Recycling Challenges",
    category: "E-Waste",
    image: "https://picsum.photos/seed/solar/800/600",
    readTime: "7 min read",
    content: "As solar adoption grows, so does the need for panel recycling. Panels contain valuable silicon, silver, and copper, but their complex construction makes separation difficult. New technologies are making this process more efficient.",
  },
];

const materialsDatabase = [
  { name: "PET (Polyethylene Terephthalate)", category: "Plastic", code: "1", recyclability: "High", commonItems: "Water bottles, soda bottles, peanut butter jars" },
  { name: "HDPE (High-Density Polyethylene)", category: "Plastic", code: "2", recyclability: "High", commonItems: "Milk jugs, detergent bottles, shampoo bottles" },
  { name: "PVC (Polyvinyl Chloride)", category: "Plastic", code: "3", recyclability: "Low", commonItems: "Pipes, shower curtains, medical tubing" },
  { name: "LDPE (Low-Density Polyethylene)", category: "Plastic", code: "4", recyclability: "Moderate", commonItems: "Grocery bags, bread bags, bubble wrap" },
  { name: "PP (Polypropylene)", category: "Plastic", code: "5", recyclability: "Moderate", commonItems: "Yogurt containers, bottle caps, straws" },
  { name: "PS (Polystyrene)", category: "Plastic", code: "6", recyclability: "Low", commonItems: "Styrofoam, disposable plates, egg cartons" },
  { name: "Other (BPA, Polycarbonate)", category: "Plastic", code: "7", recyclability: "Low", commonItems: "Baby bottles, compact discs, nylon" },
  { name: "Aluminum Cans", category: "Metal", recyclability: "High", commonItems: "Soda cans, beer cans, food tins" },
  { name: "Steel/Tin Cans", category: "Metal", recyclability: "High", commonItems: "Soup cans, coffee cans, paint cans" },
  { name: "Copper Wiring", category: "Metal", recyclability: "High", commonItems: "Electrical wires, plumbing pipes" },
  { name: "Brass Fittings", category: "Metal", recyclability: "High", commonItems: "Plumbing fixtures, musical instruments" },
  { name: "Stainless Steel", category: "Metal", recyclability: "High", commonItems: "Kitchen sinks, cutlery, appliances" },
  { name: "Cardboard (Corrugated)", category: "Paper", recyclability: "High", commonItems: "Shipping boxes, pizza boxes (clean)" },
  { name: "Mixed Paper", category: "Paper", recyclability: "High", commonItems: "Mail, magazines, catalogs" },
  { name: "Newspaper", category: "Paper", recyclability: "High", commonItems: "Daily papers, inserts" },
  { name: "Office Paper", category: "Paper", recyclability: "High", commonItems: "Printer paper, envelopes" },
  { name: "Clear Glass", category: "Glass", recyclability: "High", commonItems: "Food jars, beverage bottles" },
  { name: "Brown Glass (Amber)", category: "Glass", recyclability: "High", commonItems: "Beer bottles, medicine jars" },
  { name: "Green Glass (Emerald)", category: "Glass", recyclability: "High", commonItems: "Wine bottles, sparkling water bottles" },
  { name: "Smartphones", category: "E-Waste", recyclability: "High", commonItems: "Old iPhones, Android devices" },
  { name: "Laptops", category: "E-Waste", recyclability: "High", commonItems: "MacBooks, PC laptops" },
  { name: "Desktop Computers", category: "E-Waste", recyclability: "High", commonItems: "Towers, monitors" },
  { name: "Printers", category: "E-Waste", recyclability: "Moderate", commonItems: "Inkjet, laser printers" },
  { name: "Lithium-Ion Batteries", category: "Hazardous", recyclability: "Moderate", commonItems: "Phone batteries, laptop batteries" },
  { name: "Alkaline Batteries", category: "Hazardous", recyclability: "Moderate", commonItems: "AA, AAA, D batteries" },
  { name: "Lead-Acid Batteries", category: "Hazardous", recyclability: "High", commonItems: "Car batteries" },
  { name: "CFL Light Bulbs", category: "Hazardous", recyclability: "Moderate", commonItems: "Compact fluorescent lamps" },
  { name: "LED Bulbs", category: "E-Waste", recyclability: "Moderate", commonItems: "Light emitting diodes" },
  { name: "Motor Oil", category: "Hazardous", recyclability: "High", commonItems: "Used engine oil" },
  { name: "Tires", category: "Rubber", recyclability: "Moderate", commonItems: "Car tires, bike tires" },
  { name: "Cotton Clothing", category: "Textiles", recyclability: "Moderate", commonItems: "T-shirts, jeans" },
  { name: "Polyester Fabric", category: "Textiles", recyclability: "Moderate", commonItems: "Activewear, fleece" },
  { name: "Wool", category: "Textiles", recyclability: "Moderate", commonItems: "Sweaters, blankets" },
  { name: "Leather", category: "Textiles", recyclability: "Low", commonItems: "Shoes, belts, jackets" },
  { name: "Concrete", category: "Construction", recyclability: "High", commonItems: "Demolition waste" },
  { name: "Asphalt Shingles", category: "Construction", recyclability: "Moderate", commonItems: "Roofing material" },
  { name: "Drywall (Gypsum)", category: "Construction", recyclability: "Moderate", commonItems: "Wallboard" },
  { name: "Wood Pallets", category: "Construction", recyclability: "High", commonItems: "Shipping pallets" },
  { name: "Food Scraps", category: "Organic", recyclability: "High", commonItems: "Fruit peels, vegetable ends" },
  { name: "Yard Trimmings", category: "Organic", recyclability: "High", commonItems: "Grass, leaves, branches" },
  { name: "Coffee Grounds", category: "Organic", recyclability: "High", commonItems: "Used coffee" },
  { name: "Eggshells", category: "Organic", recyclability: "High", commonItems: "Calcium rich waste" },
  { name: "Wine Corks (Natural)", category: "Organic", recyclability: "Moderate", commonItems: "Bottle stoppers" },
  { name: "Tetra Pak", category: "Mixed", recyclability: "Moderate", commonItems: "Milk cartons, juice boxes" },
  { name: "Aerosol Cans (Empty)", category: "Metal", recyclability: "Moderate", commonItems: "Hairspray, spray paint" },
  { name: "Propane Tanks", category: "Hazardous", recyclability: "Moderate", commonItems: "Grill tanks" },
  { name: "Ink Cartridges", category: "E-Waste", recyclability: "High", commonItems: "Printer ink" },
  { name: "CDs/DVDs", category: "Plastic", recyclability: "Low", commonItems: "Optical discs" },
  { name: "VHS Tapes", category: "Mixed", recyclability: "Low", commonItems: "Magnetic tape" },
  { name: "Mattresses", category: "Mixed", recyclability: "Moderate", commonItems: "Bedding" },
  { name: "Carpeting", category: "Textiles", recyclability: "Moderate", commonItems: "Floor covering" },
  { name: "Bubble Wrap", category: "Plastic", recyclability: "Moderate", commonItems: "Packaging" },
  { name: "Styrofoam Peanuts", category: "Plastic", recyclability: "Low", commonItems: "Packing peanuts" },
  { name: "Pizza Boxes (Greasy)", category: "Organic", recyclability: "High", commonItems: "Compostable waste" },
  { name: "Aluminum Foil", category: "Metal", recyclability: "High", commonItems: "Cooking foil" },
  { name: "Pyrex Glass", category: "Glass", recyclability: "Low", commonItems: "Baking dishes" },
  { name: "Mirrors", category: "Glass", recyclability: "Low", commonItems: "Reflective glass" },
  { name: "Window Glass", category: "Glass", recyclability: "Low", commonItems: "Building glass" },
  { name: "Light Bulbs (Incandescent)", category: "Glass", recyclability: "Low", commonItems: "Old bulbs" },
  { name: "Ceramics", category: "Stone", recyclability: "Low", commonItems: "Mugs, plates" },
  { name: "Cooking Oil", category: "Organic", recyclability: "High", commonItems: "Used fryer oil" },
  { name: "Paint (Latex)", category: "Hazardous", recyclability: "Moderate", commonItems: "Water-based paint" },
  { name: "Paint (Oil-based)", category: "Hazardous", recyclability: "Moderate", commonItems: "Solvent-based paint" },
  { name: "Pesticides", category: "Hazardous", recyclability: "Low", commonItems: "Garden chemicals" },
  { name: "Fertilizers", category: "Hazardous", recyclability: "Low", commonItems: "Plant food" },
  { name: "Smoke Detectors", category: "E-Waste", recyclability: "Moderate", commonItems: "Fire safety devices" },
  { name: "Microwaves", category: "E-Waste", recyclability: "High", commonItems: "Kitchen appliances" },
  { name: "Refrigerators", category: "E-Waste", recyclability: "High", commonItems: "Large appliances" },
  { name: "Washing Machines", category: "E-Waste", recyclability: "High", commonItems: "Laundry appliances" },
  { name: "Air Conditioners", category: "E-Waste", recyclability: "High", commonItems: "Cooling units" },
  { name: "Televisions (CRT)", category: "E-Waste", recyclability: "Moderate", commonItems: "Old tube TVs" },
  { name: "Televisions (LCD/LED)", category: "E-Waste", recyclability: "High", commonItems: "Flat screen TVs" },
  { name: "Keyboards/Mice", category: "E-Waste", recyclability: "High", commonItems: "Computer peripherals" },
  { name: "Cables/Wires", category: "E-Waste", recyclability: "High", commonItems: "USB, HDMI, power cords" },
  { name: "Game Consoles", category: "E-Waste", recyclability: "High", commonItems: "PlayStation, Xbox, Nintendo" },
  { name: "Tablets", category: "E-Waste", recyclability: "High", commonItems: "iPads, Kindles" },
  { name: "E-Readers", category: "E-Waste", recyclability: "High", commonItems: "Nooks, Kobos" },
  { name: "Digital Cameras", category: "E-Waste", recyclability: "High", commonItems: "DSLRs, point-and-shoot" },
  { name: "MP3 Players", category: "E-Waste", recyclability: "High", commonItems: "iPods, Zunes" },
  { name: "Calculators", category: "E-Waste", recyclability: "Moderate", commonItems: "Scientific, basic" },
  { name: "Electric Toothbrushes", category: "E-Waste", recyclability: "Moderate", commonItems: "Dental care" },
  { name: "Electric Shavers", category: "E-Waste", recyclability: "Moderate", commonItems: "Grooming tools" },
  { name: "Hair Dryers", category: "E-Waste", recyclability: "Moderate", commonItems: "Styling tools" },
  { name: "Toasters", category: "E-Waste", recyclability: "High", commonItems: "Small appliances" },
  { name: "Blenders", category: "E-Waste", recyclability: "High", commonItems: "Kitchen tools" },
  { name: "Coffee Makers", category: "E-Waste", recyclability: "High", commonItems: "Drip, espresso machines" },
  { name: "Vacuum Cleaners", category: "E-Waste", recyclability: "High", commonItems: "Cleaning tools" },
  { name: "Power Tools", category: "E-Waste", recyclability: "High", commonItems: "Drills, saws" },
  { name: "Lawn Mowers (Electric)", category: "E-Waste", recyclability: "High", commonItems: "Garden tools" },
  { name: "Christmas Lights", category: "E-Waste", recyclability: "High", commonItems: "Holiday decor" },
  { name: "Thermostats (Mercury)", category: "Hazardous", recyclability: "Moderate", commonItems: "Old temperature controls" },
  { name: "Fire Extinguishers", category: "Hazardous", recyclability: "Moderate", commonItems: "Safety gear" },
  { name: "Helium Tanks", category: "Hazardous", recyclability: "Moderate", commonItems: "Balloon tanks" },
  { name: "Oxygen Tanks", category: "Hazardous", recyclability: "Moderate", commonItems: "Medical gas" },
  { name: "Fluorescent Tubes", category: "Hazardous", recyclability: "Moderate", commonItems: "Long bulbs" },
  { name: "Antifreeze", category: "Hazardous", recyclability: "High", commonItems: "Coolant" },
  { name: "Brake Fluid", category: "Hazardous", recyclability: "Moderate", commonItems: "Car fluid" },
  { name: "Transmission Fluid", category: "Hazardous", recyclability: "Moderate", commonItems: "Car fluid" },
  { name: "Gasoline", category: "Hazardous", recyclability: "Moderate", commonItems: "Old fuel" },
  { name: "Kerosene", category: "Hazardous", recyclability: "Moderate", commonItems: "Heater fuel" },
];

function QuizModal({ topic, onClose }: { topic: string; onClose: () => void }) {
  console.log("QuizModal mounting with topic:", topic);
  const [questions, setQuestions] = useState<QuizQuestion[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [score, setScore] = useState(0);
  const [loading, setLoading] = useState(true);
  const [showResult, setShowResult] = useState(false);
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [isCorrect, setIsCorrect] = useState<boolean | null>(null);

  React.useEffect(() => {
    const generateQuiz = async () => {
      if (!topic) return;
      setLoading(true);
      try {
        console.log(`Generating quiz for topic: ${topic}`);
        const response = await ai.models.generateContent({
          model: "gemini-3-flash-preview",
          contents: `Generate a 5-question multiple-choice quiz about ${topic}. 
          Each question must have 4 options and 1 correct answer (index 0-3).
          Ensure the questions are unique, educational, and challenging.
          Return the result as a JSON array of objects with the following structure:
          [
            {
              "question": "string",
              "options": ["string", "string", "string", "string"],
              "correctAnswer": number
            }
          ]
          Random seed: ${Math.random()}`,
          config: { responseMimeType: "application/json" }
        });
        
        const text = response.text;
        if (!text) throw new Error("Empty response from AI");
        
        const data = JSON.parse(text);
        if (!Array.isArray(data) || data.length === 0) throw new Error("Invalid quiz data format");
        
        setQuestions(data);
      } catch (err) {
        console.error("Quiz generation error:", err);
        toast.error("Failed to generate quiz. Please try again.");
        onClose();
      } finally {
        setLoading(false);
      }
    };

    generateQuiz();
  }, [topic]);

  const handleAnswer = (optionIndex: number) => {
    if (selectedOption !== null) return;
    
    setSelectedOption(optionIndex);
    const correct = optionIndex === questions[currentIndex].correctAnswer;
    setIsCorrect(correct);
    if (correct) setScore(s => s + 1);

    setTimeout(() => {
      if (currentIndex < questions.length - 1) {
        setCurrentIndex(i => i + 1);
        setSelectedOption(null);
        setIsCorrect(null);
      } else {
        finishQuiz();
      }
    }, 1500);
  };

  const finishQuiz = async () => {
    setShowResult(true);
    const user = auth.currentUser;
    if (user) {
      try {
        const pointsEarned = score * 10;
        await updateDoc(doc(db, "users", user.uid), {
          points: increment(pointsEarned)
        });
        toast.success(`You earned ${pointsEarned} points!`);
      } catch (err) {
        console.error("Error updating points:", err);
      }
    }
  };

  if (loading) {
    return (
      <div className="fixed inset-0 bg-neutral-950 z-[200] flex flex-col items-center justify-center p-8 text-center space-y-6">
        <Loader2 className="text-emerald-500 animate-spin" size={48} />
        <div className="space-y-2">
          <h3 className="text-xl font-bold">Generating Your Quiz...</h3>
          <p className="text-neutral-500 text-sm">AI is crafting 5 unique questions about {topic}</p>
        </div>
      </div>
    );
  }

  if (showResult) {
    return (
      <div className="fixed inset-0 bg-neutral-950 z-[200] flex flex-col items-center justify-center p-8 text-center space-y-8">
        <motion.div
          initial={{ scale: 0.8, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          className="space-y-4"
        >
          <div className="w-24 h-24 bg-emerald-500/10 rounded-full flex items-center justify-center text-emerald-500 mx-auto">
            <Trophy size={48} />
          </div>
          <h2 className="text-4xl font-bold">Quiz Complete!</h2>
          <p className="text-neutral-400 text-lg">
            You scored <span className="text-emerald-500 font-bold">{score}/{questions.length}</span>
          </p>
          <p className="text-neutral-500">You earned {score * 10} recycling points!</p>
        </motion.div>
        <button 
          onClick={onClose}
          className="w-full max-w-xs py-4 bg-emerald-500 text-neutral-950 rounded-2xl font-bold shadow-xl shadow-emerald-500/20"
        >
          Back to Articles
        </button>
      </div>
    );
  }

  const currentQ = questions[currentIndex];

  return (
    <div className="fixed inset-0 bg-neutral-950 z-[200] flex flex-col p-6">
      <div className="flex justify-between items-center mb-8">
        <div className="space-y-1">
          <p className="text-[10px] font-bold text-emerald-500 uppercase tracking-widest">Question {currentIndex + 1} of {questions.length}</p>
          <h3 className="text-lg font-bold text-white">{topic} Quiz</h3>
        </div>
        <button onClick={onClose} className="p-2 text-neutral-500 hover:text-white">
          <X size={24} />
        </button>
      </div>

      <div className="flex-1 flex flex-col justify-center space-y-8">
        <motion.h2 
          key={currentIndex}
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          className="text-2xl font-bold leading-tight"
        >
          {currentQ.question}
        </motion.h2>

        <div className="space-y-3">
          {currentQ.options.map((option, idx) => {
            const isSelected = selectedOption === idx;
            const isCorrectAnswer = idx === currentQ.correctAnswer;
            
            let btnClass = "bg-neutral-900 border-neutral-800 text-neutral-300";
            if (selectedOption !== null) {
              if (isCorrectAnswer) btnClass = "bg-emerald-500/20 border-emerald-500 text-emerald-500";
              else if (isSelected && !isCorrectAnswer) btnClass = "bg-rose-500/20 border-rose-500 text-rose-500";
              else btnClass = "bg-neutral-900 border-neutral-800 text-neutral-600 opacity-50";
            }

            return (
              <button
                key={idx}
                disabled={selectedOption !== null}
                onClick={() => handleAnswer(idx)}
                className={cn(
                  "w-full p-5 rounded-2xl border text-left flex items-center justify-between transition-all duration-200",
                  btnClass
                )}
              >
                <span className="text-sm font-medium">{option}</span>
                {selectedOption !== null && isCorrectAnswer && <CheckCircle2 size={18} />}
                {selectedOption !== null && isSelected && !isCorrectAnswer && <XCircle size={18} />}
              </button>
            );
          })}
        </div>
      </div>

      <div className="h-1.5 bg-neutral-900 rounded-full w-full overflow-hidden mt-8">
        <motion.div 
          className="h-full bg-emerald-500"
          initial={{ width: 0 }}
          animate={{ width: `${((currentIndex + 1) / questions.length) * 100}%` }}
        />
      </div>
    </div>
  );
}

export default function Learn() {
  const [activeCategory, setActiveCategory] = useState("All");
  const [selectedArticle, setSelectedArticle] = useState<any>(null);
  const [isQuizOpen, setIsQuizOpen] = useState(false);

  const filteredArticles = activeCategory === "All" 
    ? articles 
    : articles.filter(a => a.category === activeCategory);

  return (
    <div className="p-6 space-y-8">
      {/* Header */}
      <header className="space-y-2">
        <h1 className="text-3xl font-bold tracking-tight">Learn</h1>
        <p className="text-neutral-500 text-sm leading-relaxed">
          Discover the impact of recycling and master the methods to handle different materials.
        </p>
      </header>

      {/* Search */}
      <div className="bg-neutral-900 rounded-2xl border border-neutral-800 px-4 flex items-center gap-3">
        <Search size={18} className="text-neutral-500" />
        <input
          type="text"
          placeholder="Search topics, materials..."
          className="bg-transparent border-none focus:ring-0 text-sm py-4 w-full"
        />
      </div>

      {/* Categories */}
      <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-hide">
        {categories.map((cat) => (
          <button
            key={cat}
            onClick={() => setActiveCategory(cat)}
            className={cn(
              "px-5 py-2 rounded-full text-xs font-bold uppercase tracking-widest whitespace-nowrap transition-all duration-200",
              activeCategory === cat 
                ? "bg-emerald-500 text-neutral-950 shadow-lg shadow-emerald-500/20" 
                : "bg-neutral-900 text-neutral-500 border border-neutral-800 hover:text-neutral-300"
            )}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Featured Article */}
      <motion.section
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="relative h-64 rounded-3xl overflow-hidden group cursor-pointer"
        onClick={() => setSelectedArticle(articles[0])}
      >
        <img 
          src={articles[0].image} 
          alt="Featured" 
          className="absolute inset-0 w-full h-full object-cover transition-transform duration-700 group-hover:scale-110"
          referrerPolicy="no-referrer"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-neutral-950 via-neutral-950/20 to-transparent" />
        <div className="absolute bottom-0 left-0 right-0 p-6 space-y-2">
          <span className="bg-emerald-500 text-neutral-950 px-2 py-1 rounded-md text-[10px] font-bold uppercase tracking-widest">
            Featured
          </span>
          <h2 className="text-xl font-bold text-white leading-tight">{articles[0].title}</h2>
          <div className="flex items-center gap-2 text-neutral-400 text-xs">
            <BookOpen size={14} />
            <span>{articles[0].readTime}</span>
          </div>
        </div>
      </motion.section>

      {/* Article List */}
      <section className="space-y-4">
        <h3 className="text-xs font-bold text-neutral-500 uppercase tracking-widest">Recent Articles</h3>
        <div className="space-y-4">
          {filteredArticles.map((article, idx) => (
            <motion.div
              key={article.id}
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: idx * 0.1 }}
              onClick={() => setSelectedArticle(article)}
              className="bg-neutral-900 p-4 rounded-2xl border border-neutral-800 flex gap-4 cursor-pointer active:scale-98 transition-transform"
            >
              <img 
                src={article.image} 
                alt={article.title} 
                className="w-20 h-20 rounded-xl object-cover"
                referrerPolicy="no-referrer"
              />
              <div className="flex-1 flex flex-col justify-between py-1">
                <div>
                  <span className="text-[10px] font-bold text-emerald-500 uppercase tracking-widest">
                    {article.category}
                  </span>
                  <h4 className="text-sm font-bold text-white line-clamp-2 mt-1">{article.title}</h4>
                </div>
                <div className="flex items-center gap-2 text-neutral-500 text-[10px]">
                  <BookOpen size={12} />
                  <span>{article.readTime}</span>
                </div>
              </div>
              <div className="flex items-center text-neutral-700">
                <ChevronRight size={20} />
              </div>
            </motion.div>
          ))}
        </div>
      </section>

      {/* Material Database Section */}
      <section className="space-y-6 pt-4">
        <div className="flex items-center justify-between">
          <h3 className="text-xs font-bold text-neutral-500 uppercase tracking-widest">Material Database (100+)</h3>
          <span className="text-[10px] bg-emerald-500/10 text-emerald-500 px-2 py-1 rounded font-bold">Verified Data</span>
        </div>
        
        <div className="grid grid-cols-1 gap-3">
          {materialsDatabase.slice(0, 10).map((mat, idx) => (
            <motion.div
              key={mat.name}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: idx * 0.05 }}
              className="bg-neutral-900/50 p-4 rounded-2xl border border-neutral-800/50 flex flex-col gap-2"
            >
              <div className="flex justify-between items-start">
                <div className="space-y-1">
                  <h4 className="text-sm font-bold text-white">{mat.name}</h4>
                  <div className="flex gap-2">
                    <span className="text-[10px] text-neutral-500 font-medium">{mat.category}</span>
                    {mat.code && <span className="text-[10px] text-emerald-500 font-bold">Code: {mat.code}</span>}
                  </div>
                </div>
                <span className={cn(
                  "text-[10px] font-bold px-2 py-0.5 rounded uppercase",
                  mat.recyclability === "High" ? "bg-emerald-500/10 text-emerald-500" :
                  mat.recyclability === "Moderate" ? "bg-amber-500/10 text-amber-500" :
                  "bg-rose-500/10 text-rose-500"
                )}>
                  {mat.recyclability} Recyclability
                </span>
              </div>
              <p className="text-[11px] text-neutral-400 leading-relaxed">
                <span className="text-neutral-500 font-bold">Common items:</span> {mat.commonItems}
              </p>
            </motion.div>
          ))}
          
          <button className="w-full py-4 bg-neutral-900 border border-neutral-800 rounded-2xl text-neutral-400 text-sm font-bold hover:text-white transition-colors">
            View All 100+ Materials
          </button>
        </div>
      </section>

      {/* Article Detail Modal */}
      <AnimatePresence>
        {selectedArticle && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-neutral-950 z-[100] overflow-y-auto"
          >
            <div className="relative h-80">
              <img 
                src={selectedArticle.image} 
                alt={selectedArticle.title} 
                className="w-full h-full object-cover"
                referrerPolicy="no-referrer"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-neutral-950 to-transparent" />
              <button 
                onClick={() => setSelectedArticle(null)}
                className="absolute top-6 left-6 w-10 h-10 bg-neutral-900/50 backdrop-blur-md rounded-full flex items-center justify-center text-white border border-white/10"
              >
                <ChevronRight className="rotate-180" size={20} />
              </button>
            </div>

            <div className="p-8 -mt-12 relative space-y-6">
              <div className="space-y-2">
                <span className="bg-emerald-500 text-neutral-950 px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-widest">
                  {selectedArticle.category}
                </span>
                <h2 className="text-3xl font-bold text-white leading-tight">{selectedArticle.title}</h2>
                <div className="flex items-center gap-4 text-neutral-500 text-xs font-medium">
                  <div className="flex items-center gap-1">
                    <BookOpen size={14} />
                    <span>{selectedArticle.readTime}</span>
                  </div>
                </div>
              </div>

              <div className="h-px bg-neutral-800 w-full" />

              <div className="space-y-4 text-neutral-400 leading-relaxed text-lg">
                <p>{selectedArticle.content}</p>
                <p>
                  Recycling is not just about waste management; it's about resource preservation. When we recycle, we reduce the need for mining and processing raw materials, which in turn lowers greenhouse gas emissions and saves energy.
                </p>
                <div className="bg-neutral-900 p-6 rounded-3xl border border-emerald-500/20 space-y-3">
                  <h5 className="text-emerald-500 font-bold uppercase tracking-widest text-xs flex items-center gap-2">
                    <Info size={14} /> Pro Tip
                  </h5>
                  <p className="text-sm text-neutral-300">
                    Always clean your recyclables. Food residue can contaminate entire batches of recycling, especially paper and plastic. A quick rinse goes a long way in ensuring your waste actually gets recycled.
                  </p>
                </div>
              </div>

              <div className="flex flex-col gap-3">
                <button 
                  onClick={() => {
                    console.log("Opening quiz for:", selectedArticle.category);
                    setIsQuizOpen(true);
                  }}
                  className="w-full py-4 bg-emerald-500 text-neutral-950 rounded-2xl font-bold flex items-center justify-center gap-2 shadow-xl shadow-emerald-500/20 active:scale-95 transition-transform"
                >
                  Take Quiz to Earn Points <ArrowRight size={18} />
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Quiz Modal */}
      <AnimatePresence>
        {isQuizOpen && selectedArticle && (
          <QuizModal 
            topic={selectedArticle.category} 
            onClose={() => setIsQuizOpen(false)} 
          />
        )}
      </AnimatePresence>
    </div>
  );
}
