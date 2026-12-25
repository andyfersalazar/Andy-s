#!/bin/sh
# Torneo entre rivales vecinos, 32 partidas por pareja, en tres hilos (unos 15 minutos). Uso: tools/tournament.sh carpeta [semilla]
cd "$(dirname "$0")/.." || exit 1; O=$1; Z=${2:-21}; mkdir -p "$O"
run() { while [ $# -gt 0 ]; do nice -n 10 node tools/match.ts "$1" "$2" "$3" "$4" > "$O/$1-$2-$4.log" 2>&1; shift 4; done; }
run vera akira 16 "$Z" vera akira 16 $((Z + 1)) & run akira valeria 32 "$Z" lola nilo 32 "$Z" bruno lola 32 "$Z" & run valeria tomas 32 "$Z" tomas ines 32 "$Z" ines mateo 32 "$Z" mateo carmen 32 "$Z" carmen bruno 32 "$Z" & wait
