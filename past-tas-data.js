/* Past teaching assistants shown on tigermotorslean.com/past-tas, most recent first.
   Only `name` is needed (story and bio can be one paragraph or a list of paragraphs); every other field is optional and simply not shown when it is missing.
   Photos go in the past-tas/ folder (resize them to about 1200px wide first, see tools/make-thumbs.py).
   Until the list has names, the page shows blank cards.

   {
     name: 'Jane Doe',
     years: 'Fall 2019 – Spring 2021',
     now: 'Process Engineer, Mercedes-Benz U.S. International',
     photo: 'past-tas/jane-doe.jpg',
     linkedin: 'https://www.linkedin.com/in/janedoe/',
     links: [{ t: 'Portfolio', u: 'https://janedoe.com' }],
     projects: ['Kanban system for the door line', 'Check pieces for the final inspection'],
     story: 'How the lab changed them, in their own words.',
     bio: ['First paragraph.', 'Second paragraph.'],
     pics: [{ src: 'past-tas/jane-doe-lab.jpg', cap: 'Running the line, 2020' }]
   }
*/
window.TM_PAST_TAS = [
  // from her spotlight form, 2026-12-05
  {
    name: 'Abigail Williams',
    years: 'Fall 2025 – Spring 2026',
    now: 'Industrial Engineer, Omterra (formerly Siemens Energy)',
    photo: 'past-tas/abigail-williams.jpg',
    linkedin: 'https://www.linkedin.com/in/abigail-williams-b928b9215/',
    links: [{ t: 'Instagram', u: 'https://www.instagram.com/abigail.l.williams/' }],
    projects: ['Improved the lab lectures, slides and scripts', 'Color-coded vests to quickly identify team members', 'Scheduling tools for the lab spaces'],
    story: 'Being in the lab taught me how lean systems apply to everyday tasks, not just manufacturing. I use lean thinking in every aspect of my life, not just my professional career.',
    bio: ['Abigail Williams is from Orlando, Florida, and is a two-time graduate of Auburn University, with a Bachelor’s (’25) and Master’s (’26) in Industrial and Systems Engineering. She was named the 2026 JT Black Lean Engineering Student of the Year. She began her professional career with Siemens Energy in 2022, working in Field Service International. After graduating from Auburn, she joined Siemens Energy full time in Field Service Operational Improvement. She continues to work for them under their new name, Omterra, and loves her job!'],
    pics: [
      { src: 'past-tas/abigail-williams-3.jpg', cap: 'Carly and Abigail’s last lab' },
      { src: 'past-tas/abigail-williams-4.jpg', cap: 'On the line in the Tiger Motors lab' },
      { src: 'past-tas/abigail-williams-1.jpg', cap: 'With the lab team in the clock tower' },
      { src: 'past-tas/abigail-williams-2.jpg', cap: 'Recognition day, Industrial and Systems Engineering' },
      { src: 'past-tas/abigail-williams-6.jpg', cap: 'Graduation pictures in the lab' },
      { src: 'past-tas/abigail-williams-7.jpg', cap: 'Graduation pictures at station 13' },
      { src: 'past-tas/abigail-williams-5.jpg', cap: 'Graduation pictures' },
      { src: 'past-tas/abigail-williams-8.jpg', cap: 'At the Siemens Energy (now Omterra) tool facility' }
    ]
  },
  // started from the home page photo and public sources; to be completed when they send the spotlight form
  {
    name: 'Carly Walker',
    years: 'Spring 2025 – Spring 2026',
    now: 'Graduate student, Industrial and Systems Engineering, Auburn University',
    photo: 'past-tas/carly-walker.jpg',
    linkedin: 'https://www.linkedin.com/in/carly-walker-14a0a527b/',
    links: [{ t: 'Auburn Engineering news', u: 'https://eng.auburn.edu/news/2025/10/graduate-student-named-2025-jt-black-lean-engineering-student-of-the-year' }],
    story: 'I never thought I would want to work in manufacturing, but being so hands-on and involved in the lab opened that passion for me. I’ve learned how to lead, solve problems and communicate solutions effectively.',
    bio: ['Carly is from New Jersey and chose industrial and systems engineering because it blends her two favorite subjects, math and business, with Auburn’s Business-Engineering-Technology minor. As a graduate student she works in the Tiger Motors Lab and on the team behind the National Science Foundation grant that takes this experiential training beyond the lab. She was named the 2025 JT Black Lean Engineering Student of the Year, and hopes to keep working in manufacturing before moving into a managerial role.']
  },
  {
    name: 'Carlos Rabat',
    years: 'Spring 2024 – Spring 2025',
    now: 'Graduate student, Industrial and Systems Engineering, Auburn University',
    photo: 'past-tas/carlos-rabat.jpg',
    linkedin: 'https://www.linkedin.com/in/carlos-rabat-a535aa221/'
  },
  // from his spotlight form, 2026-12-22
  {
    name: 'Md Monir Hossain',
    years: 'Spring 2022 – Spring 2024',
    now: 'Professor, Food Engineering and Tea Technology, Shahjalal University of Science & Technology (SUST), Bangladesh',
    photo: 'past-tas/md-monir-hossain.jpg',
    linkedin: 'https://www.linkedin.com/in/monir-hossain-0947b8162/',
    links: [{ t: 'Facebook', u: 'https://www.facebook.com/monirsmonir' }],
    projects: ['Machine vision inspection at station 10 that flags missing parts (digital poka-yoke)', 'Ran the Lean lab activities'],
    story: ["In addition to regularly conducting Lean Lab activities, I led a project to integrate Computer Machine Vision (CMV) technology into the assembly process. The goal was an automated inspection system that detects missing components during assembly. The CMV system was installed at Station 10, with each LEGO component required at the station programmed into it, including its picking and placement sequence.", "After the operator finished the assembly and placed the product under the vision system, the CMV checked whether every required component was present and correctly positioned. It showed an “OK” signal if all components were detected; if any was missing, it showed “NO” and identified the missing part. The project digitalized the traditional Poka-Yoke (mistake-proofing) approach, reduced dependence on manual inspection, enabled real-time defect detection, and showed how Industry 4.0 technologies can strengthen Lean manufacturing.", "Today I work as an industrial consultant, helping manufacturing companies digitalize their quality assurance systems. The CMV project gave me practical experience integrating digital technologies with Lean techniques, and it helps me find opportunities to combine Industry 4.0 with Lean tools to improve quality control, reduce errors and raise operational efficiency in the industries I work with."],
    bio: ["Dr. Monir Hossain is a Bangladeshi academic and researcher. He completed his Ph.D. in Industrial and Systems Engineering at Auburn University in Spring 2024.", "He is a Professor in the Food Engineering and Tea Technology program at SUST, Bangladesh. Alongside his academic work, he is an industry consultant, helping organizations adopt digital technologies and implement Lean Production principles to improve efficiency and productivity.", "Beyond his academic and professional interests, he enjoys reading literature and travelling."],
    pics: [
      { src: 'past-tas/md-monir-hossain-1.jpg', cap: 'Setting up the machine vision inspection at station 10' },
      { src: 'past-tas/md-monir-hossain-2.jpg', cap: 'The vision system checks a finished sub-assembly: OK' },
      { src: 'past-tas/md-monir-hossain-3.jpg', cap: 'The Omron vision controller confirming every component' },
      { src: 'past-tas/md-monir-hossain-4.jpg', cap: 'A station 10 sub-assembly ready for inspection' }
    ]
  },
  // from her spotlight form, 2026-12-07
  {
    name: 'Waad Tarman',
    years: 'Fall 2022 – Fall 2023',
    now: 'Ph.D. candidate, Industrial and Systems Engineering, Auburn University',
    photo: 'past-tas/waad-tarman.jpg',
    linkedin: 'https://www.linkedin.com/in/waadtarman/',
    projects: ['Check pieces'],
    story: 'Being a TA in the LEGO Lab has been one of the most meaningful parts of my time here. The lab gives students a chance to experience a manufacturing system together: to see problems emerge, listen to one another, and work out how to improve. What has stayed with me most is the people. I’m grateful for the students, fellow TAs, and everyone who brought their energy and care to the lab. Dr. Tom Devall’s approach has shaped how I think about Lean: learn by doing, respect the people doing the work, and keep improving together. I’ve learned as much from being part of that team as I have from teaching in it.',
    bio: ['Waad Tarman is a Ph.D. candidate in Industrial and Systems Engineering at Auburn University. Her research focuses on the reliability of lead-free solder joints in electronic assemblies. At Auburn, Waad has served as Instructor of Record for Electronics Manufacturing Systems and supported courses in Lean Systems, Project Management and Six Sigma. She served as a student liaison to the GEA Board of Directors and as president of Auburn’s GEA and SMTA student chapters. Her honors include the SMTA JoAnn Stromberg Student Leader Scholarship, multiple GEA scholarships and leadership awards, and the Charles Hutchins Educational Grant.']
  },
  // from his spotlight form, 2026-12-06
  {
    name: 'Abdallah Alakayleh',
    years: 'Fall 2021 – Summer 2022',
    now: 'Reliability Engineer II, Rheem Manufacturing, Montgomery, AL',
    photo: 'past-tas/abdallah-alakayleh.jpg',
    linkedin: 'https://www.linkedin.com/in/aalakayleh',
    projects: ['Redesigned work instructions to support mistake-proofing', 'Built physical prototypes as visual assembly references', 'Supported the PLC system and camera vision implementation'],
    story: 'The lab taught me how simple solutions can make a significant difference in preventing mistakes and improving processes. It shaped the way I approach engineering problems, with a focus on prevention rather than correction.',
    bio: ['Abdallah worked as a teaching assistant in the Tiger Motors Lab while pursuing his doctoral studies at Auburn University. He earned his Ph.D. in Industrial and Systems Engineering in 2026 and holds a Lean Six Sigma Green Belt certification from Auburn University. After graduation, he joined Rheem Manufacturing as a Reliability Engineer II, where he supports new product development, continuous improvement initiatives, reliability testing and data-driven engineering decisions.'],
    pics: [
      { src: 'past-tas/abdallah-alakayleh-6.jpg', cap: 'With the Tiger Motors Lab team at the lean manufacturing training for GE Aviation, Spring 2022' },
      { src: 'past-tas/abdallah-alakayleh-1.jpg', cap: 'The lab team during the GE Aviation training, Spring 2022' },
      { src: 'past-tas/abdallah-alakayleh-5.jpg', cap: 'Taking notes during a training run' },
      { src: 'past-tas/abdallah-alakayleh-2.jpg', cap: 'With fellow TAs in the lab' },
      { src: 'past-tas/abdallah-alakayleh-4.jpg', cap: 'In the Lego lab' },
      { src: 'past-tas/abdallah-alakayleh-3.jpg', cap: 'Between the Lego lab stations' }
    ]
  },
  // from his spotlight form, 2026-12-07
  {
    name: 'Dipo Olutade',
    years: 'Fall 2021 – Spring 2022',
    now: 'Continuous Improvement Specialist',
    photo: 'past-tas/dipo-olutade.jpg',
    projects: ['Jidoka check fixture to confirm a quality build at the station', '5S project for the lab', 'Reprogrammed the automated line: Omron cameras, robotic arm and andon system', 'Developed training material for the class'],
    story: 'Working in the lab helped me understand the principles of lean and its two building blocks, run an automated factory and its metrics, including OEE, takt time and cycle time, and train operators to run a lean production system.',
    bio: ['Dipo is an operational excellence project manager focused on improving processes through targeted improvement projects. He holds a Green Belt and is a PMI-certified Project Manager, and he is interested in improving people, processes and products.'],
    pics: [
      { src: 'past-tas/dipo-olutade-2.jpg', cap: 'Lean manufacturing training for GE Aviation in the Tiger Motors Lab' },
      { src: 'past-tas/dipo-olutade-4.jpg', cap: 'Reviewing the line metrics during the GE Aviation training' },
      { src: 'past-tas/dipo-olutade-1.jpg', cap: 'With fellow TAs in the lab' },
      { src: 'past-tas/dipo-olutade-3.jpg', cap: 'On the line in the Tiger Motors Lab' }
    ]
  },
  // from his spotlight form, 2026-12-05
  {
    name: 'Jonathan White',
    years: 'Spring 2018 – Spring 2021',
    now: 'Technical Leader, GE Aerospace',
    photo: 'past-tas/jonathan-white.jpg',
    linkedin: 'https://www.linkedin.com/in/jwhiteei',
    projects: ['Implemented the andon lights', 'Initial LightGuide setup', 'Ergonomic stations'],
    story: 'Deeply embedded lean principles, which has enabled a high level of execution at GE Aerospace.',
    bio: ['Jonathan worked in the Tiger Motors Lab from his freshman year through his Master’s degree. He left the lab for an offer at GE Aerospace that followed their Tiger Motors tour. At GE Aerospace, Jonathan owned multiple products as an Industrial Engineer and led the new product introduction (NPI) for the LEAP-1B HPT Durability upgrade in Auburn. He is now a Technical Leader at the site.'],
    pics: [
      { src: 'past-tas/jonathan-white-1.jpg', cap: 'With Tom after coming back to guest lecture' },
      { src: 'past-tas/jonathan-white-2.jpg', cap: 'With LightGuide in the Lego lab' },
      { src: 'past-tas/jonathan-white-3.jpg', cap: 'With an engine at GE Aerospace' },
      { src: 'past-tas/jonathan-white-4.jpg', cap: 'The CFM LEAP-1B engine' }
    ]
  },
  // from his spotlight form, 2026-12-06
  {
    name: 'Ali Aldubaisi',
    years: 'Spring 2014 – Fall 2019',
    now: 'Assistant Professor, Yamamah University',
    photo: 'past-tas/ali-aldubaisi.jpg',
    linkedin: 'https://www.linkedin.com/in/alialdubaisi',
    projects: ['Helped colleagues and fellow students with projects across the lab', 'Saw the lab grow from an empty basement into a mini assembly plant'],
    story: 'The lab helped me develop myself more than I developed parts of the lab. It had many smart people and very supportive leadership from Dr. Devall, who was always there to provide the leadership the lab needed to grow organically. I have seen it grow from a simple empty basement that no one knew about to a mini assembly plant with almost every key feature of a manufacturing system. It shaped my understanding of lean manufacturing, leadership and management: I learned skills and experienced concepts that many experienced manufacturing professionals don’t fully comprehend.',
    bio: ['Dr. Aldubaisi is an assistant professor at Yamamah University in Khobar, Saudi Arabia, where he teaches lean six sigma, industrial automation and manufacturing processes. He is also the co-op coordinator for the College of Engineering. His research focuses on reliability and maintenance in energy and power systems. Before joining YU he was a professor of practice at New Mexico State University, and before that he worked in manufacturing as a reliability engineer and continuous improvement consultant.']
  },
  // from her spotlight form, 2026-12-10
  {
    name: 'Ashley Soileau',
    years: 'Fall 2017 – Fall 2018',
    now: 'Assistant Professor of Operations Management, Lipscomb University, Nashville, TN',
    photo: 'past-tas/ashley-soileau.jpg',
    linkedin: 'https://www.linkedin.com/in/ashley-soileau/',
    projects: ['Kanban system for managing incoming demand'],
    story: 'Being part of the Tiger Motors LEGO Lab allowed me to explore two of my greatest professional passions: teaching and manufacturing. I had the unique opportunity to first learn Lean manufacturing concepts as a student and then teach those same concepts as a teaching assistant to both students and local automotive industry professionals. Today, as a professor of operations management, I continue to teach many of the same principles I learned in the lab.',
    bio: ['Dr. Ashley Soileau is an Assistant Professor of Operations Management in the College of Business at Lipscomb University and an Affiliated Assistant Research Professor with the Interdisciplinary Center for Advanced Manufacturing Systems (ICAMS) at Auburn University. She previously served as a research fellow with the National Institute of Standards and Technology (NIST) through the competitive Graduate Fellowships for STEM Diversity program.',
      'Her doctoral research, Data and Information Flow Improvements in Manufacturing, examined inefficiencies in manufacturing information flows and opportunities to improve operational decision-making. Her current research focuses on smart manufacturing, digital transformation, and the adoption of emerging technologies, including artificial intelligence, automation, and data analytics, with an emphasis on overcoming technology adoption barriers and advancing practical solutions for small- and medium-sized manufacturers. She holds a B.S., M.S., and Ph.D. in Industrial and Systems Engineering from Auburn University.'],
    pics: [
      { src: 'past-tas/ashley-soileau-1.jpg', cap: 'Teaching high school students in the LEGO Lab' },
      { src: 'past-tas/ashley-soileau-2.jpg', cap: 'With fellow TA Delanie “Blue” (Caldwell) Wright before their master’s graduation' }
    ]
  },
  // from her spotlight form, 2026-12-16. TA semesters not given and not found online; estimated from her Auburn Ph.D. (2018, per Adelphi), assuming she was not in the lab her last year
  {
    name: 'Zahra Sedighi Maman',
    years: 'Fall 2017 – Fall 2018',
    now: 'Associate Professor of Decision Sciences and Director of the MS in Business Analytics, Adelphi University, New York',
    photo: 'past-tas/zahra-sedighi-maman.jpg',
    linkedin: 'https://www.linkedin.com/in/zahra-sedighi-maman-652b4353/',
    links: [{ t: 'Adelphi profile', u: 'https://www.adelphi.edu/faculty/profiles/profile.php?PID=0870' }],
    projects: ["Redesigned the Kanban cards", "Improved the standardized work instructions", "Refined the production simulations", "Explored a video-based quality inspection system at each workstation", "Hands-on Lean training for an Alabama automotive company"],
    story: ["My experience in the Tiger Motors Lab had a lasting impact on my career as an educator. One of the most valuable aspects of Dr. Devall’s course was the wealth of practical knowledge and managerial experience he brought from the automotive industry. Through his firsthand experiences, he demonstrated how Lean principles extend beyond textbooks to address complex operational and managerial challenges in manufacturing environments.", "What made the Tiger Motors Lab particularly remarkable was its ability to recreate the complexities and challenges of an actual automotive production line through a LEGO-based simulation. From production bottlenecks, inventory buildup, and quality issues to workflow inefficiencies and coordination across workstations, the lab allowed both students and manufacturing professionals to experience firsthand many of the challenges manufacturing organizations face. Dr. Devall’s ability to connect these experiences with academic principles made learning engaging, practical, and meaningful.", "After graduating from Auburn, I carried many of these lessons into my own classroom at Adelphi University. Beyond teaching MBA students Lean principles such as just-in-time production, quality management, Kanban systems, inventory management, standardized work, and 5S, I encourage them to develop a continuous improvement mindset, critically evaluate processes, identify sources of waste, and understand how operational decisions create value for organizations and their customers.", "What I learned from Dr. Devall went far beyond Lean production. His approach helped shape my teaching philosophy and reinforced my belief that effective education is not simply about transferring knowledge but about transforming how students think, approach problems, and make decisions. As an educator, I strive to create learning experiences that connect theory with practice, translate knowledge into action, and develop the analytical and managerial skills necessary to become effective leaders. These principles continue to guide how I design and deliver my courses.", "It is particularly rewarding to know that the knowledge and perspectives I gained at the Tiger Motors Lab continue to reach a new generation of business professionals through my teaching. I am deeply grateful to Dr. Devall for his mentorship, his generosity in sharing his industry experience, and the lasting influence he has had on my development as an educator."],
    bio: ["Zahra is an Associate Professor of Analytics and Director of the MS in Business Analytics program at Adelphi University’s Robert B. Willumstad School of Business. She holds a Ph.D. and an M.Eng. in Industrial and Systems Engineering from Auburn University. Her research focuses on data-driven decision-making in healthcare informatics to improve clinical insight and operational efficiency. Since 2019, she has served as a judge for the Innovative Applications in Analytics Award (IAAA) and is an Associate Editor of the Journal of Modelling in Management. Her research has been published in journals including Scientific Reports, International Journal of Medical Informatics, Risk Analysis, Biomedical Signal Processing and Control, Expert Systems with Applications, and Applied Ergonomics.", "In the lab she took Dr. Devall’s Lean Production course, then served as a teaching assistant: preparing the lab, guiding students through the hands-on production exercises, and helping lead a day of Lean training for an Alabama automotive company. A fond memory is welcoming John Shook, a pioneer in bringing the Toyota Production System to the United States, to the lab and speaking with him personally."],
    pics: [
      { src: 'past-tas/zahra-sedighi-maman-1.jpg', cap: 'On an Auburn Engineering banner, inspecting LEGO cars built by students in the Lean Production Lab' }
    ]
  },
  // from his spotlight form, 2026-12-05
  {
    name: 'Gang Hao',
    years: 'Fall 2012 – Spring 2015',
    now: 'Simulation Engineer, Magna International',
    photo: 'past-tas/gang-hao.jpg',
    linkedin: 'https://www.linkedin.com/in/gang-hao-a4a0511b/',
    projects: ['Helped develop the Kanban systems and standardized work instructions', 'Developed PLC programming instructional modules for hands-on learning and training'],
    story: 'My experience as a Teaching Assistant in Tiger Motors gave me a deep and comprehensive understanding of lean manufacturing principles and practices, including Kanban systems, Value Stream Mapping and PLC programming. The knowledge and practical skills I gained continue to benefit me in my current professional role.',
    bio: ['I worked as a Teaching Assistant in Tiger Motors from Fall 2012 to Spring 2015. Those three years of hands-on experience laid a solid foundation for my professional career.', 'I currently work at Magna International, one of the world’s largest automotive parts manufacturers. I develop manufacturing line simulation models, help Magna’s plants optimize their operations, and support the design of efficient and robust future manufacturing facilities.', 'My professional journey began at Tiger Motors, and the knowledge, practical skills and manufacturing mindset I developed there continue to benefit me throughout my career. I am truly grateful for this experience and its lasting impact on my professional growth.']
  },
  // from his spotlight form, 2026-12-10
  {
    name: 'Raja Chezhian',
    years: 'Spring 2011 – Spring 2012',
    now: 'Advanced Manufacturing Engineering Manager, Lear Corporation',
    photo: 'past-tas/raja-chezhian.jpg',
    linkedin: 'https://www.linkedin.com/in/raja-chezhian-0bb20729',
    projects: ['Vision system implementation', 'Robotic end-of-arm tooling and programming'],
    story: 'Hands-on real-world experience of implementing lean principles, being able to interact and share the learning with undergraduate students as a TA helped me be ready to take on real world challenges.',
    bio: ['Experienced management professional focused on project management, increasing equipment efficiencies and profit-generating manufacturing strategies, with hands-on knowledge to achieve measurable results.', 'Raja was part of the team that got the Tiger Motors lab started, from the first official lab on January 19, 2012.'],
    pics: [
      { src: 'past-tas/raja-chezhian-1.jpg', cap: 'Tiger Motors’ first official lab, January 19, 2012, with the team that got the lab started' },
      { src: 'past-tas/raja-chezhian-2.jpg', cap: 'The original product: 277 pieces, 15 workstations, a 74.2-second takt' },
      { src: 'past-tas/raja-chezhian-3.jpg', cap: 'An early workstation: Velcro-backed work instructions, stock on hand and wheels for flexibility' }
    ]
  }
];
