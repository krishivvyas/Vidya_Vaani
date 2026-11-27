import type { SampleChapter } from "./types";

export const POLYMORPHISM_CHAPTER: SampleChapter = {
  id: "oop-polymorphism",
  title: "Object Oriented Programming: Polymorphism",
  subject: "Object Oriented Programming",
  text: `Polymorphism means "many forms". In object oriented programming it allows one interface, such as a method name, to be used for different underlying forms or data types. It improves flexibility and reusability of code.
There are two types of polymorphism. Compile time polymorphism, also called static binding, is achieved through method overloading: several methods in the same class share a name but differ in the number or type of parameters. The compiler decides which method to call.
Runtime polymorphism, also called dynamic binding, is achieved through method overriding: a subclass provides its own implementation of a method already defined in its parent class, using inheritance. The method that runs is decided at runtime based on the actual object, even when the reference variable is of the parent class type.
For example, a parent class Shape has a method area(). The subclasses Circle and Rectangle override area(). A Shape reference that points to a Circle object calls the Circle version at runtime.
Polymorphism depends on inheritance and works together with encapsulation and abstraction. Abstract classes and interfaces define a common contract that different classes implement in their own way.`,
  questions: [
    {
      topic: "Polymorphism basics",
      text: {
        "gu-en": "OOP ma polymorphism su che, ane te kem useful che?",
        "hi-en": "OOP mein polymorphism kya hai, aur yeh kyun useful hai?",
        "mr-en": "OOP madhe polymorphism mhanje kay, ani te ka useful aahe?",
        "ta-en": "OOP-la polymorphism na enna, adhu yen useful?",
      },
      rubric: [
        { concept: "many forms", keywords: ["many forms", "different forms"] },
        { concept: "one interface or method name for different types", keywords: ["same name", "one interface", "same method"] },
        { concept: "flexibility and reusability", keywords: ["reusability", "reuse", "flexible", "flexibility"] },
      ],
    },
    {
      topic: "Overloading vs overriding",
      text: {
        "gu-en": "Method overloading ane method overriding vacche su difference che?",
        "hi-en": "Method overloading aur method overriding mein kya difference hai?",
        "mr-en": "Method overloading ani method overriding madhe kay farak aahe?",
        "ta-en": "Method overloading-kum method overriding-kum enna difference?",
      },
      rubric: [
        { concept: "overloading uses same name with different parameters", keywords: ["parameters", "arguments", "same class"] },
        { concept: "overloading is compile time", keywords: ["compile time", "static"] },
        { concept: "overriding redefines parent method in subclass", keywords: ["subclass", "child class", "parent", "inheritance"] },
        { concept: "overriding is runtime", keywords: ["runtime", "run time", "dynamic"] },
      ],
    },
    {
      topic: "Dynamic binding",
      text: {
        "gu-en": "Runtime polymorphism ma dynamic binding kevi rite thay che? Shape example thi samjhavo.",
        "hi-en": "Runtime polymorphism mein dynamic binding kaise hota hai? Shape example se samjhaiye.",
        "mr-en": "Runtime polymorphism madhe dynamic binding kasa hota? Shape example ne samjhava.",
        "ta-en": "Runtime polymorphism-la dynamic binding epdi nadakkudhu? Shape example vechu sollunga.",
      },
      rubric: [
        { concept: "parent reference points to child object", keywords: ["reference", "parent class", "object"] },
        { concept: "method decided at runtime by actual object", keywords: ["runtime", "actual object", "decided"] },
        { concept: "subclass override such as circle area", keywords: ["circle", "rectangle", "area", "override"] },
      ],
    },
  ],
};
