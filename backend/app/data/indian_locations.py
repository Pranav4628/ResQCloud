"""
Indian States and Cities reference data for ResQCloud.

Covers all 28 states and 8 union territories. Each state has
the most prominent cities, ensuring 95%+ of real-world use cases
are served by the dropdown. Responders can type a custom city
if theirs is not listed.
"""

# All Indian states and union territories in alphabetical order
INDIAN_STATES = [
    "Andhra Pradesh",
    "Arunachal Pradesh",
    "Assam",
    "Bihar",
    "Chhattisgarh",
    "Goa",
    "Gujarat",
    "Haryana",
    "Himachal Pradesh",
    "Jharkhand",
    "Karnataka",
    "Kerala",
    "Madhya Pradesh",
    "Maharashtra",
    "Manipur",
    "Meghalaya",
    "Mizoram",
    "Nagaland",
    "Odisha",
    "Punjab",
    "Rajasthan",
    "Sikkim",
    "Tamil Nadu",
    "Telangana",
    "Tripura",
    "Uttar Pradesh",
    "Uttarakhand",
    "West Bengal",
    # Union Territories
    "Andaman and Nicobar Islands",
    "Chandigarh",
    "Dadra and Nagar Haveli and Daman and Diu",
    "Delhi",
    "Jammu and Kashmir",
    "Ladakh",
    "Lakshadweep",
    "Puducherry",
]

# Major cities per state/UT
STATE_CITIES: dict[str, list[str]] = {
    "Andhra Pradesh": [
        "Visakhapatnam", "Vijayawada", "Guntur", "Nellore", "Kurnool",
        "Rajahmundry", "Tirupati", "Kakinada", "Kadapa", "Anantapur",
        "Vizianagaram", "Eluru", "Ongole", "Nandyal", "Chittoor",
    ],
    "Arunachal Pradesh": [
        "Itanagar", "Naharlagun", "Pasighat", "Tezpur", "Bomdila",
        "Ziro", "Along", "Tezu", "Aalo",
    ],
    "Assam": [
        "Guwahati", "Silchar", "Dibrugarh", "Jorhat", "Nagaon",
        "Tinsukia", "Tezpur", "Bongaigaon", "Dhubri", "Lakhimpur",
        "Sivasagar", "Goalpara", "Karimganj", "Kamrup",
    ],
    "Bihar": [
        "Patna", "Gaya", "Bhagalpur", "Muzaffarpur", "Purnia",
        "Darbhanga", "Bihar Sharif", "Arrah", "Begusarai", "Katihar",
        "Munger", "Chhapra", "Samastipur", "Sitamarhi", "Motihari",
    ],
    "Chhattisgarh": [
        "Raipur", "Bhilai", "Bilaspur", "Korba", "Durg",
        "Rajnandgaon", "Jagdalpur", "Raigarh", "Ambikapur", "Dhamtari",
        "Chirmiri", "Dalli Rajhara",
    ],
    "Goa": [
        "Panaji", "Margao", "Vasco da Gama", "Mapusa", "Ponda",
        "Bicholim", "Curchorem", "Sanquelim", "Calangute",
    ],
    "Gujarat": [
        "Ahmedabad", "Surat", "Vadodara", "Rajkot", "Bhavnagar",
        "Jamnagar", "Gandhinagar", "Junagadh", "Anand", "Nadiad",
        "Morbi", "Surendranagar", "Bharuch", "Navsari", "Valsad",
        "Mehsana", "Patan", "Amreli", "Porbandar", "Palanpur",
    ],
    "Haryana": [
        "Faridabad", "Gurgaon", "Panipat", "Ambala", "Yamunanagar",
        "Rohtak", "Hisar", "Karnal", "Sonipat", "Panchkula",
        "Bhiwani", "Sirsa", "Bahadurgarh", "Jind", "Thanesar",
        "Kaithal", "Rewari", "Palwal",
    ],
    "Himachal Pradesh": [
        "Shimla", "Mandi", "Solan", "Dharamsala", "Palampur",
        "Baddi", "Nahan", "Paonta Sahib", "Kullu", "Chamba",
        "Una", "Hamirpur", "Bilaspur", "Rampur",
    ],
    "Jharkhand": [
        "Ranchi", "Jamshedpur", "Dhanbad", "Bokaro Steel City", "Deoghar",
        "Phusro", "Hazaribagh", "Giridih", "Ramgarh", "Medininagar",
        "Chirkunda", "Chatra", "Simdega",
    ],
    "Karnataka": [
        "Bengaluru", "Mysuru", "Hubli-Dharwad", "Mangaluru", "Belagavi",
        "Kalaburagi", "Ballari", "Vijayapura", "Shivamogga", "Tumakuru",
        "Davanagere", "Bidar", "Raichur", "Udupi", "Manipal",
        "Hassan", "Bagalkot", "Chikkamagaluru", "Kolar", "Chitradurga",
    ],
    "Kerala": [
        "Thiruvananthapuram", "Kochi", "Kozhikode", "Kollam", "Thrissur",
        "Palakkad", "Alappuzha", "Kannur", "Kasaragod", "Kottayam",
        "Malappuram", "Pathanamthitta", "Idukki", "Wayanad",
        "Ernakulam", "Munnar",
    ],
    "Madhya Pradesh": [
        "Indore", "Bhopal", "Jabalpur", "Gwalior", "Ujjain",
        "Sagar", "Dewas", "Satna", "Ratlam", "Rewa",
        "Murwara", "Singrauli", "Burhanpur", "Khandwa", "Bhind",
        "Morena", "Shivpuri", "Vidisha", "Chhatarpur", "Damoh",
    ],
    "Maharashtra": [
        "Mumbai", "Pune", "Nagpur", "Thane", "Nashik",
        "Aurangabad", "Solapur", "Kolhapur", "Amravati", "Navi Mumbai",
        "Sangli", "Jalgaon", "Akola", "Latur", "Dhule",
        "Ahmednagar", "Chandrapur", "Parbhani", "Ichalkaranji", "Jalna",
        "Ambarnath", "New Mumbai", "Bhiwandi", "Nanded", "Vasai-Virar",
    ],
    "Manipur": [
        "Imphal", "Thoubal", "Bishnupur", "Churachandpur", "Kakching",
        "Ukhrul", "Senapati", "Tamenglong",
    ],
    "Meghalaya": [
        "Shillong", "Tura", "Nongstoin", "Jowai", "Baghmara",
        "Resubelpara", "Williamnagar",
    ],
    "Mizoram": [
        "Aizawl", "Lunglei", "Saiha", "Champhai", "Kolasib",
        "Serchhip", "Lawngtlai",
    ],
    "Nagaland": [
        "Kohima", "Dimapur", "Mokokchung", "Tuensang", "Wokha",
        "Zunheboto", "Phek", "Mon",
    ],
    "Odisha": [
        "Bhubaneswar", "Cuttack", "Rourkela", "Brahmapur", "Sambalpur",
        "Puri", "Balasore", "Baripada", "Bhadrak", "Jharsuguda",
        "Jeypore", "Bargarh", "Paradip", "Koraput", "Kendujhar",
    ],
    "Punjab": [
        "Ludhiana", "Amritsar", "Jalandhar", "Patiala", "Bathinda",
        "Mohali", "Hoshiarpur", "Batala", "Pathankot", "Moga",
        "Abohar", "Malerkotla", "Muktsar", "Phagwara", "Kapurthala",
        "Zirakpur", "Khanna", "Firozpur",
    ],
    "Rajasthan": [
        "Jaipur", "Jodhpur", "Kota", "Bikaner", "Ajmer",
        "Udaipur", "Bhilwara", "Alwar", "Bharatpur", "Sikar",
        "Sri Ganganagar", "Pali", "Kishangarh", "Beawar", "Hanumangarh",
        "Dhaulpur", "Tonk", "Baran", "Chittorgarh", "Nagaur",
    ],
    "Sikkim": [
        "Gangtok", "Namchi", "Geyzing", "Mangan", "Rangpo",
        "Jorethang",
    ],
    "Tamil Nadu": [
        "Chennai", "Coimbatore", "Madurai", "Tiruchirappalli", "Salem",
        "Tirunelveli", "Tiruppur", "Vellore", "Erode", "Thoothukkudi",
        "Dindigul", "Thanjavur", "Ranipet", "Sivakasi", "Karur",
        "Udhagamandalam", "Hosur", "Nagercoil", "Kanchipuram", "Kumarapalayam",
    ],
    "Telangana": [
        "Hyderabad", "Warangal", "Nizamabad", "Khammam", "Karimnagar",
        "Ramagundam", "Mahbubnagar", "Nalgonda", "Adilabad", "Suryapet",
        "Miryalaguda", "Jagtial", "Mancherial", "Kothagudem", "Siddipet",
        "Secunderabad",
    ],
    "Tripura": [
        "Agartala", "Udaipur", "Dharmanagar", "Kailashahar", "Belonia",
        "Khowai", "Ambassa",
    ],
    "Uttar Pradesh": [
        "Lucknow", "Kanpur", "Ghaziabad", "Agra", "Varanasi",
        "Meerut", "Prayagraj", "Bareilly", "Aligarh", "Moradabad",
        "Saharanpur", "Gorakhpur", "Noida", "Firozabad", "Jhansi",
        "Muzaffarnagar", "Mathura", "Rampur", "Shahjahanpur", "Farrukhabad",
        "Mau", "Hapur", "Etawah", "Mirzapur", "Bulandshahr",
        "Ayodhya", "Vrindavan",
    ],
    "Uttarakhand": [
        "Dehradun", "Haridwar", "Roorkee", "Haldwani", "Rudrapur",
        "Kashipur", "Rishikesh", "Kotdwar", "Ramnagar", "Pithoragarh",
        "Almora", "Nainital", "Mussoorie", "Tehri",
    ],
    "West Bengal": [
        "Kolkata", "Howrah", "Durgapur", "Asansol", "Siliguri",
        "Maheshtala", "Rajpur Sonarpur", "South Dumdum", "Bardhaman",
        "North Dumdum", "Barasat", "Baranagar", "Kharagpur", "Haldia",
        "Cooch Behar", "Jalpaiguri", "Malda", "Murshidabad", "Krishnanagar",
        "Bankura", "Purulia", "Midnapore", "Balurghat",
    ],
    # Union Territories
    "Andaman and Nicobar Islands": [
        "Port Blair", "Car Nicobar", "Mayabunder", "Rangat", "Diglipur",
    ],
    "Chandigarh": [
        "Chandigarh",
    ],
    "Dadra and Nagar Haveli and Daman and Diu": [
        "Silvassa", "Daman", "Diu",
    ],
    "Delhi": [
        "New Delhi", "Delhi", "Dwarka", "Rohini", "Noida (NCR)",
        "Gurgaon (NCR)", "Faridabad (NCR)", "Ghaziabad (NCR)", "Narela",
        "Shahdara", "Janakpuri", "Pitampura", "Lajpat Nagar", "Saket",
    ],
    "Jammu and Kashmir": [
        "Srinagar", "Jammu", "Baramulla", "Anantnag", "Sopore",
        "Pulwama", "Udhampur", "Kathua", "Poonch", "Rajouri",
    ],
    "Ladakh": [
        "Leh", "Kargil", "Zanskar", "Nubra",
    ],
    "Lakshadweep": [
        "Kavaratti", "Agatti", "Amini",
    ],
    "Puducherry": [
        "Puducherry", "Karaikal", "Mahe", "Yanam",
    ],
}


def get_states() -> list[str]:
    """Return all Indian states and union territories."""
    return INDIAN_STATES


def get_cities_for_state(state: str) -> list[str]:
    """
    Return major cities for the given state.
    Returns an empty list if the state is not found.
    """
    return STATE_CITIES.get(state, [])
