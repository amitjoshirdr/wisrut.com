import csv, os

# Additional GS questions (5 per paper)
gs_rows = [
 ("UPSCM-GS1-006","GS1","U1","Indian Heritage","Which dynasty built the Konark Sun Temple?","Chola","Ganga","Vijayanagara","Maurya","B","The Konark Sun Temple was built by the Eastern Ganga dynasty.", "medium"),
 ("UPSCM-GS1-007","GS1","U2","Modern History","Who founded the Indian National Congress?","A.O. Hume","Dadabhai Naoroji","W.C. Bonnerjee","Surendranath Banerjee","A","A.O. Hume is credited with founding the INC in 1885.", "easy"),
 ("UPSCM-GS1-008","GS1","U3","World History","The Russian Revolution occurred in","1914","1917","1920","1923","B","The Russian Revolution took place in 1917.", "easy"),
 ("UPSCM-GS1-009","GS1","U4","Society","Scheduled Castes are provided reservation under which article?","Article 15","Article 16","Article 17","Article 14","B","Article 16(4) allows reservation in public employment.", "medium"),
 ("UPSCM-GS1-010","GS1","U5","Geography","Which river is known as the 'Sorrow of Bihar'?","Ganga","Kosi","Son","Gandak","B","The Kosi river is called the Sorrow of Bihar.", "easy"),
 ("UPSCM-GS2-006","GS2","U1","Polity","The basic structure doctrine was laid down in","Kesavananda Bharati case","Golak Nath case","Minerva Mills case","Maneka Gandhi case","A","Kesavananda Bharati (1973) established the basic structure doctrine.", "medium"),
 ("UPSCM-GS2-007","GS2","U2","Governance","RTI Act was enacted in","2000","2005","2010","2015","B","The Right to Information Act was enacted in 2005.", "easy"),
 ("UPSCM-GS2-008","GS2","U3","International Relations","ASEAN was founded in","1965","1967","1970","1975","B","ASEAN was founded in 1967.", "easy"),
 ("UPSCM-GS2-009","GS2","U4","Social Justice","MGNREGA guarantees how many days of wage employment?","100 days","150 days","200 days","50 days","A","MGNREGA guarantees 100 days of wage employment per household per year.", "easy"),
 ("UPSCM-GS2-010","GS2","U5","Polity","The Vice President is the ex-officio Chairman of","Lok Sabha","Rajya Sabha","Planning Commission","NITI Aayog","B","The Vice President is the ex-officio Chairman of the Rajya Sabha.", "easy"),
 ("UPSCM-GS3-006","GS3","U1","Economy","Fiscal deficit is","Revenue minus expenditure","Total expenditure minus total receipts excluding borrowings","GDP minus exports","Imports minus exports","B","Fiscal deficit = total expenditure - total receipts (excluding borrowings).", "medium"),
 ("UPSCM-GS3-007","GS3","U2","Science and Technology","The first Indian satellite was","Aryabhata","Bhaskara","Rohini","INSAT-1A","A","Aryabhata was India's first satellite, launched in 1975.", "easy"),
 ("UPSCM-GS3-008","GS3","U3","Environment","Kyoto Protocol deals with","Ozone depletion","Greenhouse gases","Biodiversity","Desertification","B","The Kyoto Protocol deals with greenhouse gas emissions.", "medium"),
 ("UPSCM-GS3-009","GS3","U4","Security","Which agency handles internal security intelligence in India?","IB","RAW","CBI","NIA","A","The Intelligence Bureau (IB) handles internal security intelligence.", "medium"),
 ("UPSCM-GS3-010","GS3","U5","Disaster Management","Which scale measures earthquake magnitude?","Beaufort","Richter","Saffir-Simpson","Fujita","B","The Richter scale measures earthquake magnitude.", "easy"),
 ("UPSCM-GS4-006","GS4","U1","Ethics","Kantian ethics is based on","Consequences","Duty","Virtue","Utility","B","Kantian ethics is deontological, based on duty.", "medium"),
 ("UPSCM-GS4-007","GS4","U2","Attitude","Aptitude refers to","Innate ability","Learned skill","Emotional state","Moral value","A","Aptitude refers to innate ability or talent.", "easy"),
 ("UPSCM-GS4-008","GS4","U3","Aptitude","Which is not a civil service value?","Integrity","Impartiality","Corruption","Accountability","C","Corruption is not a civil service value.", "easy"),
 ("UPSCM-GS4-009","GS4","U4","Case Studies","Utilitarianism seeks","Greatest good for greatest number","Duty regardless of outcome","Virtue cultivation","Rule following","A","Utilitarianism seeks the greatest good for the greatest number.", "medium"),
 ("UPSCM-GS4-010","GS4","U5","Ethics","The concept of 'Public Interest' relates to","Private gain"," Collective welfare","Personal ambition","Political power","B","Public interest relates to collective welfare.", "easy"),
]

path = "content/exams/upsc-mains/questions.csv"
with open(path, "a", newline="", encoding="utf-8") as f:
    w = csv.writer(f)
    for r in gs_rows:
        w.writerow([r[0],r[1],r[2],r[3],r[4],r[5],r[6],r[7],r[8],r[9],r[10],r[11],"draft","UPSC Mains","2026-12-25","unknown","","","",""])
print("appended GS rows")
os.makedirs("content/exams/upsc-optional-psir", exist_ok=True)
print("ok")
