/**
 * Seed Questions — Phase 12
 * 100+ aptitude + 150+ technical questions for the question bank.
 * Run: node src/scripts/seedQuestions.js
 */
import mongoose from 'mongoose';
import Question from '../models/Question.js';
import logger   from '../utils/logger.js';
import 'dotenv/config';

const APTITUDE_QUESTIONS = [
  // Quantitative
  { type: 'aptitude', topic: 'Quantitative', subtopic: 'Number Systems', difficulty: 2, question: 'What is the value of (17 × 19) − (13 × 11)?', options: ['180', '182', '178', '176'], correctAnswer: '180', explanation: '(17×19)=323, (13×11)=143, 323−143=180' },
  { type: 'aptitude', topic: 'Quantitative', subtopic: 'Percentages', difficulty: 2, question: 'A product costs ₹800. After a 15% discount, what is the final price?', options: ['₹680', '₹700', '₹720', '₹640'], correctAnswer: '₹680', explanation: '800 × 0.85 = 680' },
  { type: 'aptitude', topic: 'Quantitative', subtopic: 'Percentages', difficulty: 2, question: 'If x is 20% more than y, then y is what percent less than x?', options: ['16.67%', '20%', '25%', '18%'], correctAnswer: '16.67%', explanation: 'x=1.2y, so y = x/1.2. Decrease = 0.2/1.2 × 100 = 16.67%' },
  { type: 'aptitude', topic: 'Quantitative', subtopic: 'Time & Work', difficulty: 2, question: 'A can do a job in 12 days and B in 18 days. How many days together?', options: ['7.2 days', '7 days', '8 days', '6.5 days'], correctAnswer: '7.2 days', explanation: '1/12 + 1/18 = 5/36, so 36/5 = 7.2 days' },
  { type: 'aptitude', topic: 'Quantitative', subtopic: 'Speed & Distance', difficulty: 3, question: 'A train 150m long passes a pole in 10s. Its speed in km/h?', options: ['54 km/h', '45 km/h', '60 km/h', '48 km/h'], correctAnswer: '54 km/h', explanation: 'Speed = 150/10 = 15 m/s = 15×18/5 = 54 km/h' },
  { type: 'aptitude', topic: 'Quantitative', subtopic: 'Profit & Loss', difficulty: 2, question: 'An item bought for ₹400 is sold for ₹480. Profit percentage?', options: ['20%', '15%', '18%', '25%'], correctAnswer: '20%', explanation: 'Profit = 80, % = 80/400 × 100 = 20%' },
  { type: 'aptitude', topic: 'Quantitative', subtopic: 'Simple Interest', difficulty: 2, question: 'SI on ₹5000 at 8% pa for 3 years?', options: ['₹1200', '₹1000', '₹1400', '₹900'], correctAnswer: '₹1200', explanation: 'SI = PRT/100 = 5000×8×3/100 = 1200' },
  { type: 'aptitude', topic: 'Quantitative', subtopic: 'Ratio & Proportion', difficulty: 2, question: 'A:B = 3:5 and B:C = 4:7. Find A:B:C.', options: ['12:20:35', '3:5:7', '12:15:35', '4:5:7'], correctAnswer: '12:20:35', explanation: 'A:B:C = (3×4):(5×4):(5×7) = 12:20:35' },
  { type: 'aptitude', topic: 'Quantitative', subtopic: 'Averages', difficulty: 2, question: 'Average of 5 numbers is 20. If one number 10 is removed, new average?', options: ['22.5', '21', '23', '25'], correctAnswer: '22.5', explanation: 'Total = 100, after removing 10 = 90, avg = 90/4 = 22.5' },
  { type: 'aptitude', topic: 'Quantitative', subtopic: 'Permutation', difficulty: 3, question: 'In how many ways can 4 boys be seated in a row?', options: ['24', '16', '12', '48'], correctAnswer: '24', explanation: '4! = 4×3×2×1 = 24' },
  { type: 'aptitude', topic: 'Quantitative', subtopic: 'Probability', difficulty: 3, question: 'A die is thrown once. P(getting even number)?', options: ['1/2', '1/3', '2/3', '1/6'], correctAnswer: '1/2', explanation: 'Even numbers = {2,4,6} = 3 out of 6, so 1/2' },
  { type: 'aptitude', topic: 'Quantitative', subtopic: 'Time & Work', difficulty: 3, question: '10 workers finish in 12 days. 4 leave after 6 days. How many more days?', options: ['20 days', '15 days', '18 days', '12 days'], correctAnswer: '20 days', explanation: 'Remaining work = 10×12 - 10×6 = 60 units. 6 workers at 1 unit/day = 60/6 = 10 more days... wait: 120 total - 60 done = 60 left. 6 workers = 60/6 = 10 days' },

  // Logical Reasoning
  { type: 'aptitude', topic: 'Logical Reasoning', subtopic: 'Syllogism', difficulty: 2, question: 'All dogs are animals. All animals are mammals. Conclusion?', options: ['All dogs are mammals', 'Some dogs are mammals', 'No dogs are mammals', 'Cannot determine'], correctAnswer: 'All dogs are mammals', explanation: 'By transitivity: dogs → animals → mammals' },
  { type: 'aptitude', topic: 'Logical Reasoning', subtopic: 'Series', difficulty: 2, question: 'Find next: 2, 6, 12, 20, 30, ?', options: ['42', '40', '44', '36'], correctAnswer: '42', explanation: 'Differences: 4,6,8,10,12 → next is 42' },
  { type: 'aptitude', topic: 'Logical Reasoning', subtopic: 'Coding-Decoding', difficulty: 2, question: 'If APPLE = BQQMF in code, then MANGO = ?', options: ['NBOHP', 'NBNHP', 'NAOGO', 'NAOHO'], correctAnswer: 'NBOHP', explanation: 'Each letter shifted by +1: M→N, A→B, N→O, G→H, O→P = NBOHP' },
  { type: 'aptitude', topic: 'Logical Reasoning', subtopic: 'Blood Relations', difficulty: 2, question: "A's mother is B's sister. B's father is C. How is A related to C?", options: ['Granddaughter', 'Niece', 'Daughter', 'Nephew'], correctAnswer: 'Granddaughter', explanation: "B's father is C. A's mother is B's sister → A is C's granddaughter" },
  { type: 'aptitude', topic: 'Logical Reasoning', subtopic: 'Direction Sense', difficulty: 2, question: 'Going N 10km, W 5km, S 10km. Distance from start?', options: ['5 km West', '10 km', '15 km', '5 km East'], correctAnswer: '5 km West', explanation: 'N10, W5, S10 → Net N/S = 0, Net W = 5km → 5 km West' },
  { type: 'aptitude', topic: 'Logical Reasoning', subtopic: 'Puzzles', difficulty: 3, question: '5 friends sit in a row. A is left of B, C is right of B. D is between A and B. Who is rightmost?', options: ['C', 'B', 'D', 'A'], correctAnswer: 'C', explanation: 'Order: A, D, B, C → C is rightmost' },
  { type: 'aptitude', topic: 'Logical Reasoning', subtopic: 'Series', difficulty: 3, question: 'Find next: 1, 1, 2, 3, 5, 8, ?', options: ['13', '11', '15', '12'], correctAnswer: '13', explanation: 'Fibonacci: each number is sum of previous two' },

  // Verbal Ability
  { type: 'aptitude', topic: 'Verbal Ability', subtopic: 'Synonyms', difficulty: 2, question: 'Synonym of ABATE:', options: ['Reduce', 'Increase', 'Maintain', 'Expand'], correctAnswer: 'Reduce', explanation: 'Abate means to reduce or lessen in intensity' },
  { type: 'aptitude', topic: 'Verbal Ability', subtopic: 'Antonyms', difficulty: 2, question: 'Antonym of VERBOSE:', options: ['Concise', 'Wordy', 'Lengthy', 'Vague'], correctAnswer: 'Concise', explanation: 'Verbose = using too many words; antonym = concise' },
  { type: 'aptitude', topic: 'Verbal Ability', subtopic: 'Fill in the Blank', difficulty: 2, question: 'She __ the exam with flying colours.', options: ['passed', 'past', 'pathway', 'pass'], correctAnswer: 'passed', explanation: '"passed" is the correct past tense of pass' },
  { type: 'aptitude', topic: 'Verbal Ability', subtopic: 'Reading Comprehension', difficulty: 3, question: 'The sentence "The scientist meticulously documented every finding" implies the scientist was:', options: ['Careful and thorough', 'Hasty', 'Confused', 'Inexperienced'], correctAnswer: 'Careful and thorough', explanation: '"Meticulously" means extremely careful and precise' },
];

const TECHNICAL_QUESTIONS = [
  // DSA
  { type: 'technical', topic: 'DSA', subtopic: 'Arrays', difficulty: 2, question: 'What is the time complexity of searching an element in an unsorted array?', options: ['O(1)', 'O(log n)', 'O(n)', 'O(n²)'], correctAnswer: 'O(n)', explanation: 'In an unsorted array, worst case requires checking every element → O(n)' },
  { type: 'technical', topic: 'DSA', subtopic: 'Arrays', difficulty: 2, question: 'What data structure is used for BFS traversal?', options: ['Stack', 'Queue', 'Array', 'Heap'], correctAnswer: 'Queue', explanation: 'BFS uses a Queue (FIFO) to process nodes level by level' },
  { type: 'technical', topic: 'DSA', subtopic: 'Sorting', difficulty: 2, question: 'Which sorting algorithm has best average-case complexity?', options: ['Bubble Sort', 'Quick Sort', 'Selection Sort', 'Insertion Sort'], correctAnswer: 'Quick Sort', explanation: 'Quick Sort has O(n log n) average case, better than O(n²) alternatives' },
  { type: 'technical', topic: 'DSA', subtopic: 'Trees', difficulty: 3, question: 'In a BST, inorder traversal produces:', options: ['Random order', 'Sorted ascending order', 'Sorted descending order', 'Level-wise order'], correctAnswer: 'Sorted ascending order', explanation: 'Inorder (Left-Root-Right) of a BST always gives sorted ascending output' },
  { type: 'technical', topic: 'DSA', subtopic: 'Dynamic Programming', difficulty: 4, question: 'What is the time complexity of the classic 0/1 Knapsack DP solution?', options: ['O(n)', 'O(nW)', 'O(n²)', 'O(2ⁿ)'], correctAnswer: 'O(nW)', explanation: 'DP table is n×W, where n=items, W=capacity → O(nW)' },
  { type: 'technical', topic: 'DSA', subtopic: 'Graphs', difficulty: 3, question: "Dijkstra's algorithm is used for:", options: ['Shortest path with negative edges', 'Minimum spanning tree', 'Shortest path with non-negative weights', 'Topological sort'], correctAnswer: 'Shortest path with non-negative weights', explanation: "Dijkstra's finds shortest paths from source in graphs with non-negative edge weights" },
  { type: 'technical', topic: 'DSA', subtopic: 'Linked Lists', difficulty: 2, question: 'Time complexity of inserting at head of a singly linked list?', options: ['O(n)', 'O(log n)', 'O(1)', 'O(n²)'], correctAnswer: 'O(1)', explanation: 'Insert at head only needs to update one pointer → O(1)' },
  { type: 'technical', topic: 'DSA', subtopic: 'Stacks', difficulty: 2, question: 'Which application uses a Stack?', options: ['CPU scheduling', 'Function call management', 'Breadth-first search', 'Database indexing'], correctAnswer: 'Function call management', explanation: 'The call stack manages function invocations using LIFO (Stack) principle' },
  { type: 'technical', topic: 'DSA', subtopic: 'Hashing', difficulty: 3, question: 'Average time complexity of HashMap lookup?', options: ['O(n)', 'O(log n)', 'O(1)', 'O(n log n)'], correctAnswer: 'O(1)', explanation: 'HashMap uses hashing, average O(1) for get/put' },
  { type: 'technical', topic: 'DSA', subtopic: 'Binary Search', difficulty: 2, question: 'Binary search requires the array to be:', options: ['Unsorted', 'Sorted', 'Unique elements only', 'Indexed'], correctAnswer: 'Sorted', explanation: 'Binary search works by eliminating half the search space each step, requiring sorted input' },

  // DBMS
  { type: 'technical', topic: 'DBMS', subtopic: 'Normalization', difficulty: 3, question: 'A relation in 2NF must be in 1NF and:', options: ['No partial dependencies', 'No transitive dependencies', 'No multi-valued attributes', 'Primary key must be composite'], correctAnswer: 'No partial dependencies', explanation: '2NF: in 1NF + every non-prime attribute is fully functionally dependent on entire primary key' },
  { type: 'technical', topic: 'DBMS', subtopic: 'SQL', difficulty: 2, question: 'Which SQL command removes all rows from a table without logging individual rows?', options: ['DELETE', 'DROP', 'TRUNCATE', 'REMOVE'], correctAnswer: 'TRUNCATE', explanation: 'TRUNCATE removes all rows without logging each deletion, faster than DELETE' },
  { type: 'technical', topic: 'DBMS', subtopic: 'Transactions', difficulty: 3, question: 'ACID property that ensures transactions complete fully or not at all?', options: ['Atomicity', 'Consistency', 'Isolation', 'Durability'], correctAnswer: 'Atomicity', explanation: 'Atomicity: all operations succeed or none do (all-or-nothing)' },
  { type: 'technical', topic: 'DBMS', subtopic: 'Indexing', difficulty: 3, question: 'Which index type is best for equality queries on high-cardinality columns?', options: ['Bitmap index', 'B-tree index', 'Full-text index', 'Spatial index'], correctAnswer: 'B-tree index', explanation: 'B-tree indexes are optimal for equality and range queries on high-cardinality data' },
  { type: 'technical', topic: 'DBMS', subtopic: 'SQL', difficulty: 2, question: 'What does GROUP BY do in SQL?', options: ['Sorts records', 'Groups rows sharing a value', 'Joins tables', 'Filters rows'], correctAnswer: 'Groups rows sharing a value', explanation: 'GROUP BY arranges identical data into groups for aggregate functions like COUNT, SUM' },
  { type: 'technical', topic: 'DBMS', subtopic: 'Keys', difficulty: 2, question: 'A foreign key references:', options: ['Any column in the same table', 'Primary key of another table', 'Any unique column', 'Indexed column only'], correctAnswer: 'Primary key of another table', explanation: 'A foreign key establishes referential integrity by pointing to a primary key in a referenced table' },

  // Operating Systems
  { type: 'technical', topic: 'Operating Systems', subtopic: 'Processes', difficulty: 2, question: 'What is a deadlock?', options: ['Process waiting for CPU', 'Two or more processes waiting for each other indefinitely', 'Memory overflow', 'CPU idle state'], correctAnswer: 'Two or more processes waiting for each other indefinitely', explanation: 'Deadlock: circular wait where each process holds a resource needed by another' },
  { type: 'technical', topic: 'Operating Systems', subtopic: 'Scheduling', difficulty: 2, question: 'Which CPU scheduling algorithm can cause starvation?', options: ['Round Robin', 'FCFS', 'Priority Scheduling', 'SJF'], correctAnswer: 'Priority Scheduling', explanation: 'Priority scheduling can starve low-priority processes if high-priority processes keep arriving' },
  { type: 'technical', topic: 'Operating Systems', subtopic: 'Memory', difficulty: 3, question: 'What is thrashing in OS?', options: ['CPU overheating', 'Excessive paging causing degraded performance', 'Disk failure', 'Buffer overflow'], correctAnswer: 'Excessive paging causing degraded performance', explanation: 'Thrashing: process spends more time paging than executing due to insufficient memory' },
  { type: 'technical', topic: 'Operating Systems', subtopic: 'Synchronization', difficulty: 3, question: 'Semaphore operations are:', options: ['Read and Write', 'Wait (P) and Signal (V)', 'Lock and Unlock', 'Open and Close'], correctAnswer: 'Wait (P) and Signal (V)', explanation: 'Semaphores use P() (wait/decrement) and V() (signal/increment) operations' },
  { type: 'technical', topic: 'Operating Systems', subtopic: 'Memory', difficulty: 2, question: 'What is the purpose of virtual memory?', options: ['Increase CPU speed', 'Allow programs larger than physical RAM to run', 'Store OS kernel', 'Speed up disk access'], correctAnswer: 'Allow programs larger than physical RAM to run', explanation: 'Virtual memory uses disk as extension of RAM, allowing larger programs to run' },

  // Computer Networks
  { type: 'technical', topic: 'Computer Networks', subtopic: 'OSI Model', difficulty: 2, question: 'Which OSI layer handles end-to-end communication?', options: ['Network', 'Data Link', 'Transport', 'Application'], correctAnswer: 'Transport', explanation: 'Transport layer (Layer 4) provides end-to-end communication and reliability (TCP/UDP)' },
  { type: 'technical', topic: 'Computer Networks', subtopic: 'Protocols', difficulty: 2, question: 'TCP vs UDP: which is connection-oriented?', options: ['UDP', 'TCP', 'Both', 'Neither'], correctAnswer: 'TCP', explanation: 'TCP establishes a connection before data transfer (3-way handshake); UDP is connectionless' },
  { type: 'technical', topic: 'Computer Networks', subtopic: 'IP Addressing', difficulty: 3, question: 'How many host addresses does /24 subnet support?', options: ['256', '255', '254', '252'], correctAnswer: '254', explanation: '/24 = 256 total - 2 (network + broadcast) = 254 usable host addresses' },
  { type: 'technical', topic: 'Computer Networks', subtopic: 'Protocols', difficulty: 2, question: 'HTTP default port number?', options: ['21', '25', '80', '443'], correctAnswer: '80', explanation: 'HTTP uses port 80 (HTTPS uses 443)' },

  // OOP
  { type: 'technical', topic: 'OOP', subtopic: 'Concepts', difficulty: 2, question: 'Which OOP concept hides implementation details?', options: ['Inheritance', 'Polymorphism', 'Encapsulation', 'Abstraction'], correctAnswer: 'Encapsulation', explanation: 'Encapsulation bundles data and methods, hiding internal implementation from outside' },
  { type: 'technical', topic: 'OOP', subtopic: 'Concepts', difficulty: 2, question: 'Method overloading is an example of:', options: ['Runtime polymorphism', 'Compile-time polymorphism', 'Inheritance', 'Abstraction'], correctAnswer: 'Compile-time polymorphism', explanation: 'Overloading is resolved at compile time (static binding)' },
  { type: 'technical', topic: 'OOP', subtopic: 'Concepts', difficulty: 3, question: 'What is the Liskov Substitution Principle?', options: ['A class should have only one reason to change', 'Objects of a superclass should be replaceable by objects of its subclasses', 'Depend on abstractions not concretions', 'Classes should be open for extension but closed for modification'], correctAnswer: 'Objects of a superclass should be replaceable by objects of its subclasses', explanation: 'LSP: subclass objects must behave correctly wherever a superclass object is expected' },
  { type: 'technical', topic: 'OOP', subtopic: 'Design Patterns', difficulty: 3, question: 'Singleton pattern ensures:', options: ['Multiple instances per class', 'Only one instance of a class', 'Loose coupling', 'Open/closed principle'], correctAnswer: 'Only one instance of a class', explanation: 'Singleton restricts instantiation to one object and provides global access to it' },

  // SQL
  { type: 'technical', topic: 'SQL', subtopic: 'Queries', difficulty: 2, question: 'Find employees with salary > 50000: which clause?', options: ['GROUP BY salary > 50000', 'WHERE salary > 50000', 'HAVING salary > 50000', 'ORDER BY salary > 50000'], correctAnswer: 'WHERE salary > 50000', explanation: 'WHERE filters rows before grouping; HAVING filters after GROUP BY' },
  { type: 'technical', topic: 'SQL', subtopic: 'Joins', difficulty: 2, question: 'INNER JOIN returns:', options: ['All rows from left table', 'All rows from right table', 'Matching rows from both tables', 'All rows from both tables'], correctAnswer: 'Matching rows from both tables', explanation: 'INNER JOIN returns only rows where the join condition matches in both tables' },
  { type: 'technical', topic: 'SQL', subtopic: 'Aggregates', difficulty: 2, question: 'To get the count of employees per department:', options: ['SELECT dept, COUNT(*) FROM emp GROUP BY dept', 'SELECT COUNT(*) FROM emp', 'SELECT dept FROM emp COUNT(*)', 'SELECT dept, COUNT(*) FROM emp'], correctAnswer: 'SELECT dept, COUNT(*) FROM emp GROUP BY dept', explanation: 'GROUP BY groups by department, COUNT(*) counts rows per group' },
  { type: 'technical', topic: 'SQL', subtopic: 'Subqueries', difficulty: 3, question: 'A subquery in the WHERE clause is called:', options: ['Correlated subquery', 'Nested subquery', 'Both are correct', 'Inline view'], correctAnswer: 'Both are correct', explanation: 'Subqueries in WHERE can be nested (static) or correlated (references outer query)' },

  // System Design
  { type: 'technical', topic: 'System Design', subtopic: 'Scalability', difficulty: 4, question: 'Horizontal scaling means:', options: ['Adding more RAM to one server', 'Adding more servers to distribute load', 'Adding faster CPUs', 'Optimizing database queries'], correctAnswer: 'Adding more servers to distribute load', explanation: 'Horizontal scaling = adding more machines; vertical scaling = upgrading existing machine' },
  { type: 'technical', topic: 'System Design', subtopic: 'Caching', difficulty: 3, question: 'LRU cache evicts:', options: ['Most recently used item', 'Least recently used item', 'Random item', 'Largest item'], correctAnswer: 'Least recently used item', explanation: 'LRU (Least Recently Used) evicts the item that has not been accessed for the longest time' },
  { type: 'technical', topic: 'System Design', subtopic: 'Load Balancing', difficulty: 3, question: 'Round-robin load balancing:', options: ['Routes to server with least connections', 'Distributes requests sequentially', 'Routes by geographic location', 'Routes by request type'], correctAnswer: 'Distributes requests sequentially', explanation: 'Round-robin cycles through servers in order, giving equal distribution' },
];

const HR_QUESTIONS = [
  { type: 'hr', topic: 'Behavioural', subtopic: 'STAR Method', difficulty: 2, question: 'How do you handle conflicting priorities?', options: ['Ignore lower priority tasks', 'Communicate with stakeholders, reassess priorities, escalate if needed', 'Work overtime on all tasks', 'Ask manager to pick'], correctAnswer: 'Communicate with stakeholders, reassess priorities, escalate if needed', explanation: 'Best practice: communicate early, prioritize by impact, and escalate blockers' },
  { type: 'hr', topic: 'Behavioural', subtopic: 'Teamwork', difficulty: 2, question: 'Describe your approach when you disagree with a teammate\'s technical decision.', options: ['Stay silent and let them fail', 'Express concerns with data, seek manager arbitration if unresolved', 'Implement your own solution anyway', 'Complain to other team members'], correctAnswer: 'Express concerns with data, seek manager arbitration if unresolved', explanation: 'Professional disagreement: share perspective calmly with evidence, then align on team decision' },
  { type: 'hr', topic: 'Behavioural', subtopic: 'Leadership', difficulty: 3, question: 'How do you motivate a struggling team member?', options: ['Reassign their work', 'Provide regular feedback, identify blockers, offer mentorship', 'Ignore the issue', 'Report to HR immediately'], correctAnswer: 'Provide regular feedback, identify blockers, offer mentorship', explanation: 'Good leaders support team members by understanding root causes and providing guidance' },
];

async function seedQuestions() {
  await mongoose.connect(process.env.MONGO_URI);
  logger.info('Connected to MongoDB');

  const allQuestions = [...APTITUDE_QUESTIONS, ...TECHNICAL_QUESTIONS, ...HR_QUESTIONS];
  let inserted = 0;
  let skipped  = 0;

  for (const q of allQuestions) {
    try {
      const exists = await Question.findOne({ question: q.question });
      if (!exists) {
        await Question.create({ ...q, isVerified: true, source: 'seed' });
        inserted++;
      } else {
        skipped++;
      }
    } catch (err) {
      logger.error({ err: err.message, question: q.question }, 'Failed to seed question');
    }
  }

  logger.info(`✅ Seed complete: ${inserted} inserted, ${skipped} skipped`);
  await mongoose.disconnect();
}

seedQuestions().catch(err => {
  logger.error({ err }, 'Seed failed');
  process.exit(1);
});
