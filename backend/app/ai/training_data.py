"""
Sample labeled training data for the Emergency Priority Classification model.

Each tuple is (category, description_text, priority_label).
This is a small, hand-curated dataset representative of real disaster
reports. In a production system this would be replaced/expanded with
historical incident data collected over time.
"""

TRAINING_SAMPLES = [
    # --- CRITICAL ---
    ("Medical", "Person not breathing and unconscious after heart attack, needs ambulance immediately", "CRITICAL"),
    ("Fire", "Massive fire spreading fast through residential building, people trapped inside", "CRITICAL"),
    ("Flood", "Flash flood sweeping away vehicles and people, water rising very fast", "CRITICAL"),
    ("Earthquake", "Building collapsed after earthquake, multiple people trapped under debris", "CRITICAL"),
    ("Accident", "Major highway collision multiple vehicles, victims bleeding heavily unconscious", "CRITICAL"),
    ("Landslide", "Landslide has buried houses, people screaming for help under mud", "CRITICAL"),
    ("Cyclone", "Cyclone roof collapsed on family, severe injuries, trapped under rubble", "CRITICAL"),
    ("Medical", "Child drowning in flood water needs immediate rescue", "CRITICAL"),
    ("Fire", "Gas cylinder explosion caused fire, people badly burned", "CRITICAL"),
    ("Flood", "Entire village submerged, elderly and children stranded on rooftop", "CRITICAL"),
    ("Earthquake", "Hospital building damaged, patients need urgent evacuation", "CRITICAL"),
    ("Accident", "Bus fell into river, passengers trapped inside sinking vehicle", "CRITICAL"),

    # --- HIGH ---
    ("Medical", "Elderly person with severe chest pain and difficulty breathing", "HIGH"),
    ("Fire", "Fire breaking out in market area, spreading to nearby shops", "HIGH"),
    ("Flood", "Water entering ground floor homes rapidly, families need evacuation", "HIGH"),
    ("Earthquake", "Cracks appearing in building walls after tremors, residents scared", "HIGH"),
    ("Accident", "Two vehicle collision with injuries, one person unable to move leg", "HIGH"),
    ("Landslide", "Loose soil and rocks falling near residential road, houses at risk", "HIGH"),
    ("Cyclone", "Strong winds damaging rooftops, trees falling on power lines", "HIGH"),
    ("Medical", "Pregnant woman in labor needs transport to hospital urgently", "HIGH"),
    ("Fire", "Small fire in kitchen spreading to adjoining room", "HIGH"),
    ("Flood", "Road flooded and stranded vehicles, water still rising slowly", "HIGH"),
    ("Accident", "Motorcycle accident, rider has visible fracture and bleeding", "HIGH"),
    ("Earthquake", "Aftershocks felt, old building showing structural damage", "HIGH"),

    # --- MEDIUM ---
    ("Medical", "Person with high fever and vomiting needs medical attention", "MEDIUM"),
    ("Fire", "Small electrical fire in wiring, contained but needs inspection", "MEDIUM"),
    ("Flood", "Minor waterlogging in street, causing traffic disruption", "MEDIUM"),
    ("Earthquake", "Mild tremors felt, no visible damage reported yet", "MEDIUM"),
    ("Accident", "Minor scooter accident, rider has scratches and is conscious", "MEDIUM"),
    ("Landslide", "Small amount of debris on road after light rainfall", "MEDIUM"),
    ("Cyclone", "Heavy rain and wind warning issued for coastal area", "MEDIUM"),
    ("Medical", "Person twisted ankle while walking, needs first aid", "MEDIUM"),
    ("Other", "Power outage in neighborhood for several hours", "MEDIUM"),
    ("Flood", "Drainage overflow near market causing inconvenience", "MEDIUM"),
    ("Accident", "Fender bender between two cars, no injuries reported", "MEDIUM"),
    ("Fire", "Burnt smell reported from transformer, no visible flames", "MEDIUM"),

    # --- LOW ---
    ("Other", "Street light not working in residential area for a week", "LOW"),
    ("Other", "Garbage not collected for several days causing smell", "LOW"),
    ("Flood", "Small puddle of water accumulated after light rain", "LOW"),
    ("Medical", "Person has mild headache and wants general checkup advice", "LOW"),
    ("Accident", "Parked car scratched by another vehicle, no injury", "LOW"),
    ("Other", "Stray animal wandering in the neighborhood park", "LOW"),
    ("Fire", "Small controlled bonfire smoke reported by neighbor", "LOW"),
    ("Earthquake", "Slight vibration felt, likely from nearby construction work", "LOW"),
    ("Other", "Public tap leaking water continuously, wasting water", "LOW"),
    ("Landslide", "Minor soil erosion noticed on hillside path during walk", "LOW"),
    ("Cyclone", "Weather forecast shows possible rain later this week", "LOW"),
    ("Medical", "Requesting information about nearest vaccination camp", "LOW"),
]
