from openpyxl import Workbook

# Create workbook
wb = Workbook()
ws = wb.active
ws.title = "Python_MCQs"

# Headers
headers = [
    "question_text",
    "option_a",
    "option_b",
    "option_c",
    "option_d",
    "correct_answer"
]

ws.append(headers)

# Python MCQs
# questions = [
#     ["Which keyword is used to define a function in Python?", "func", "define", "def", "function", "C"],
#     ["What is the output of print(2 ** 3)?", "6", "8", "9", "5", "B"],
#     ["Which data type is used to store True or False values?", "int", "bool", "str", "float", "B"],
#     ["Which symbol is used for comments in Python?", "//", "#", "/* */", "--", "B"],
#     ["What is the correct file extension for Python files?", ".pt", ".pyt", ".py", ".python", "C"],
#     ["Which function is used to get input from user?", "input()", "get()", "scan()", "read()", "A"],
#     ["Which of these is a Python list?", "{1,2,3}", "(1,2,3)", "[1,2,3]", "<1,2,3>", "C"],
#     ["Which keyword is used to create a class in Python?", "class", "object", "struct", "define", "A"],
#     ["What does len() function return?", "Type of variable", "Length of object", "Memory size", "Index value", "B"],
#     ["Which loop is used to iterate over a sequence?", "while", "loop", "for", "repeat", "C"]
# ]

# questions = [
#     ["Which technology is commonly used for frontend development?", 
#      "Node.js", "React", "MongoDB", "Express", "B"],

#     ["Which of the following is a backend framework for Node.js?", 
#      "Angular", "Vue", "Express", "Bootstrap", "C"],

#     ["Which database is a NoSQL database commonly used in full stack applications?", 
#      "MySQL", "PostgreSQL", "MongoDB", "Oracle", "C"],

#     ["Which language is primarily used to style web pages?", 
#      "HTML", "JavaScript", "CSS", "Python", "C"],

#     ["Which HTTP method is used to send data to a server to create a resource?", 
#      "GET", "POST", "DELETE", "PUT", "B"],

#     ["Which of the following connects frontend and backend in web applications?", 
#      "API", "Compiler", "Debugger", "Loader", "A"],

#     ["Which tool is commonly used to manage project dependencies in Node.js?", 
#      "pip", "npm", "composer", "gradle", "B"],

#     ["Which JavaScript feature allows asynchronous operations?", 
#      "Promises", "Loops", "Arrays", "Variables", "A"],

#     ["Which part of full stack handles user interface?", 
#      "Database", "Backend", "Frontend", "Server", "C"],

#     ["Which protocol is used to transfer web pages over the internet?", 
#      "FTP", "SMTP", "HTTP", "SSH", "C"]
# ]

















questions = [
    ["What does AWS stand for?", 
     "Advanced Web Services", "Amazon Web Services", "Application Web Services", "Automated Web Services", "B"],

    ["Which AWS service is used to launch virtual servers?", 
     "Amazon S3", "Amazon EC2", "Amazon RDS", "Amazon Lambda", "B"],

    ["Which AWS service is used for object storage?", 
     "Amazon EC2", "Amazon S3", "Amazon DynamoDB", "Amazon VPC", "B"],

    ["Which AWS service is used to manage relational databases?", 
     "Amazon RDS", "Amazon EC2", "Amazon Lambda", "Amazon S3", "A"],

    ["Which AWS service allows running code without managing servers?", 
     "Amazon EC2", "Amazon Lambda", "Amazon VPC", "Amazon Route 53", "B"],

    ["Which AWS service is used to create isolated cloud networks?", 
     "Amazon VPC", "Amazon S3", "Amazon EC2", "Amazon CloudFront", "A"],

    ["Which AWS service is used for domain name system (DNS) management?", 
     "Amazon Route 53", "Amazon VPC", "Amazon EC2", "Amazon RDS", "A"],

    ["Which AWS service is commonly used for content delivery (CDN)?", 
     "Amazon S3", "Amazon CloudFront", "Amazon EC2", "Amazon Lambda", "B"],

    ["Which AWS service is used for NoSQL database?", 
     "Amazon RDS", "Amazon DynamoDB", "Amazon EC2", "Amazon Redshift", "B"],

    ["Which AWS service provides monitoring and logging?", 
     "Amazon CloudWatch", "Amazon S3", "Amazon VPC", "Amazon EC2", "A"]
]
# Add questions
for q in questions:
    ws.append(q)

# Save file in current folder
file_path = "aws4_mcq_10_questions.xlsx"

wb.save(file_path)

print("Excel file created successfully!")