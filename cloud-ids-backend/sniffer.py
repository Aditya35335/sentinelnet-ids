from scapy.all import sniff
import requests
from datetime import datetime
import random

print("Packet sniffer started...")

SERVER="http://localhost:5000/alert"

def detect(packet):

    if packet.haslayer("IP"):

        src = packet["IP"].src
        dst = packet["IP"].dst

        print("Packet:", src, "->", dst)

        alert = {
            "time": datetime.now().strftime("%H:%M:%S"),
            "type": "Port Scan",
            "src": src,
            "dst": dst,
            "region": "us-east-1",
            "severity": random.choice(["LOW","MEDIUM","HIGH"]),
            "confidence": random.randint(80,99),
            "blocked": True,
            "packets": random.randint(100,2000)
        }

        try:
            requests.post(SERVER,json=alert)
        except:
            pass

sniff(prn=detect, store=0)
